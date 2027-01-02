"""Revalidate curated rnv summaries against previously human-checked main text.

No automatic semantic rewrite: changed sources retain the last verified summary.
Run inside the existing traffic workflow; attempts are at least 45 minutes apart.
The quarter-hour scheduler needs headroom below the one-hour freshness limit.
"""
import copy
import datetime as dt
import hashlib
import json
import os
import pathlib
import re
import urllib.request
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit
from zoneinfo import ZoneInfo
try:
    from fetch_retry import retry_transient
except ImportError:  # imported as scripts.<module>
    from scripts.fetch_retry import retry_transient

INDEX = 'https://www.rnv-online.de/fahrtinfo/verkehrsmeldungen/'
UTC = dt.timezone.utc
MIN_ATTEMPT_INTERVAL_SECONDS = 45 * 60


class MainText(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.active = False
        self.skip = 0
        self.parts = []

    def handle_starttag(self, tag, attrs):
        if tag == 'main':
            self.active = True
        if self.active and tag in ('script', 'style'):
            self.skip += 1
        if self.active and not self.skip and tag == 'rnv-line':
            # rnv renders semantic line labels in an attribute, not a text node.
            self.parts.append('[rnv-line:' + dict(attrs).get('text', '') + ']')

    def handle_endtag(self, tag):
        if self.active and tag in ('script', 'style'):
            self.skip = max(0, self.skip - 1)
        if tag == 'main':
            self.active = False

    def handle_data(self, value):
        if self.active and not self.skip:
            self.parts.append(value)


def fingerprint(document):
    parser = MainText()
    parser.feed(document)
    text = re.sub(r'\s+', ' ', ' '.join(parser.parts)).strip()
    if not 200 <= len(text) <= 100000:
        raise ValueError('Missing or implausible original main content')
    return hashlib.sha256(text.encode()).hexdigest()


def allowed(url):
    u = urlsplit(url)
    return (u.scheme == 'https' and u.hostname == 'www.rnv-online.de'
            and not u.username and not u.password and u.port in (None, 443)
            and u.path.startswith('/fahrtinfo/verkehrsmeldungen/'))


def fetch(url):
    if not allowed(url):
        raise ValueError('Unapproved source URL')
    def fetch_once():
        with urllib.request.urlopen(url, timeout=20) as response:
            if not allowed(response.geturl()):
                raise ValueError('Unapproved source redirect')
            raw = response.read(2000001)
        if len(raw) > 2000000:
            raise ValueError('Oversized source')
        return raw.decode('utf-8')
    return retry_transient(fetch_once, label='rnv source fetch')


class SourceLinks(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links = set()
        self.pages = set()

    def handle_starttag(self, tag, attrs):
        if tag != 'a':
            return
        url = urljoin(INDEX, dict(attrs).get('href', ''))
        if allowed(url) and re.fullmatch(r'/fahrtinfo/verkehrsmeldungen/seite/[1-9][0-9]*/', urlsplit(url).path) and not urlsplit(url).query and not urlsplit(url).fragment:
            self.pages.add(url)
            return
        if (allowed(url) and url.rstrip('/') != INDEX.rstrip('/')
                and '/seite/' not in url and not urlsplit(url).query
                and not urlsplit(url).fragment):
            self.links.add(url)


def instant(value):
    stamp = dt.datetime.fromisoformat(value.replace('Z', '+00:00'))
    if stamp.tzinfo is None:
        raise ValueError('Missing timestamp timezone')
    return stamp


def revalidate(previous, fetcher=fetch, now=None):
    now = now or dt.datetime.now(UTC)
    if now.tzinfo is None:
        raise ValueError('Missing check timezone')
    data = copy.deepcopy(previous)
    if data.get('schemaVersion') != 1 or not 1 <= len(data.get('items', [])) <= 100:
        raise ValueError('Invalid curated snapshot')
    last = data.get('lastAttemptAt')
    if last and -60 <= (now - instant(last)).total_seconds() < MIN_ATTEMPT_INTERVAL_SECONDS:
        return data, [], False
    stamp = now.isoformat()
    errors = []
    known = set()
    for item in data['items']:
        url = item['sourceUrl']
        if not allowed(url) or url in known:
            raise ValueError('Invalid/duplicate source URL')
        known.add(url)
        if item['validThrough'] is None:
            if item.get('validityKind') not in ('open-ended', 'end-unconfirmed'):
                raise ValueError('Unexplained missing validity end')
            dt.date.fromisoformat(item['validFrom'])
            end = None
        else:
            end = dt.datetime.combine(dt.date.fromisoformat(item['validThrough'])
                                      + dt.timedelta(days=1), dt.time(), ZoneInfo('Europe/Berlin'))
        if end is not None and now >= end:
            # Past windows and confirmed removed pages stay archival; no retry loop.
            continue
        item['sourceCheckedAt'] = stamp
        try:
            expected = item.get('originalMainSha256', '')
            if item.get('originalFingerprintVersion') != 2 or not re.fullmatch('[a-f0-9]{64}', expected):
                raise ValueError('Original baseline requires editorial verification')
            actual = fingerprint(fetcher(url))
            if actual != expected:
                raise ValueError('Original content changed; summary requires editorial verification')
            item['checkedAt'] = stamp
            item['sourceStatus'] = 'ok'
            item.pop('sourceError', None)
        except Exception as error:
            item['sourceStatus'] = 'error'
            item['sourceError'] = str(error)[:500]
            errors.append(item['id'])
    try:
        pending, seen, discovered = [INDEX], set(), set()
        while pending:
            if len(seen) >= 5:
                raise ValueError('Original index exceeds five-page validation bound')
            page = pending.pop(0)
            seen.add(page)
            links = SourceLinks()
            links.feed(fetcher(page))
            if not links.links:
                raise ValueError('Original index contains no notice links')
            discovered.update(links.links)
            pending.extend(sorted(links.pages - seen - set(pending)))
        data['unreviewedSourceUrls'] = sorted(discovered - known)
        data['indexPageUrls'] = sorted(seen)
        data['indexNoticeCount'] = len(discovered)
        data['indexCheckedAt'] = stamp
        data.pop('indexError', None)
    except Exception as error:
        data['indexError'] = str(error)[:500]
        errors.append('index')
    # Actual attempt time, not source publication time; partial coverage stays explicit.
    data['checkedAt'] = stamp
    data['lastAttemptAt'] = stamp
    data['partial'] = True
    return data, errors, True


def main(path):
    path = pathlib.Path(path)
    previous = json.loads(path.read_text())
    result, errors, changed = revalidate(previous)
    if changed:
        temporary = path.with_suffix(path.suffix + '.tmp')
        temporary.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
        os.replace(temporary, path)
    print('rnv curated sources:', 'checked' if changed else 'not due',
          'errors:', ','.join(errors) or 'none',
          'unreviewed index links:', len(result.get('unreviewedSourceUrls', [])))
    return bool(errors)


if __name__ == '__main__':
    import sys
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else 'traffic/rnv-notices.json'))

