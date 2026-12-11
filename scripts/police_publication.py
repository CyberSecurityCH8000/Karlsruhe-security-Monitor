"""Read publication time only from the matching official NewsArticle record."""
import datetime as dt
import json
import re
from html.parser import HTMLParser
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo

class StructuredArticles(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.active = False
        self.parts = []
        self.records = []
    def handle_starttag(self, tag, attrs):
        if tag == 'script':
            self.active = dict(attrs).get('type', '').lower() == 'application/ld+json'
            self.parts = []
    def handle_data(self, data):
        if self.active:
            self.parts.append(data)
    def handle_endtag(self, tag):
        if tag == 'script' and self.active:
            try:
                self.records.append(json.loads(''.join(self.parts)))
            except (ValueError, TypeError):
                pass
            self.active = False

def publication_time(raw, url, now):
    """Presseportal's offset-free German display times use Europe/Berlin."""
    parsed = urlsplit(url)
    if parsed.scheme != 'https' or parsed.netloc != 'www.presseportal.de' or parsed.query or parsed.fragment:
        raise ValueError('Unexpected police original URL')
    if not re.fullmatch(r'/blaulicht/pm/110972/\d+', parsed.path):
        raise ValueError('Unexpected police newsroom')
    p = StructuredArticles()
    p.feed(raw.decode('utf-8-sig'))
    p.close()
    found = []
    def visit(node):
        if isinstance(node, list):
            for child in node:
                visit(child)
        elif isinstance(node, dict):
            kind = node.get('@type', [])
            kind = [kind] if isinstance(kind, str) else kind
            entity = node.get('mainEntityOfPage')
            entity = entity.get('@id') if isinstance(entity, dict) else entity
            if 'NewsArticle' in kind and (entity or node.get('url')) == url:
                value = node.get('datePublished')
                try:
                    stamp = dt.datetime.fromisoformat(value.replace('Z', '+00:00'))
                except (ValueError, TypeError, AttributeError):
                    raise ValueError('Missing valid original publication time')
                if stamp.tzinfo is None:
                    local = stamp.replace(tzinfo=ZoneInfo('Europe/Berlin'))
                    # Ambiguous autumn times and nonexistent spring times stay unknown.
                    if local.utcoffset() != local.replace(fold=1).utcoffset():
                        raise ValueError('Ambiguous local publication time')
                    if local.astimezone(dt.timezone.utc).astimezone(local.tzinfo).replace(tzinfo=None) != stamp:
                        raise ValueError('Nonexistent local publication time')
                    stamp = local
                stamp = stamp.astimezone(dt.timezone.utc)
                if stamp > now.astimezone(dt.timezone.utc) + dt.timedelta(minutes=5):
                    raise ValueError('Future original publication time')
                found.append(stamp.isoformat())
            for child in node.values():
                if isinstance(child, (dict, list)):
                    visit(child)
    visit(p.records)
    if not found or len(set(found)) != 1:
        raise ValueError('No unambiguous matching NewsArticle publication time')
    return found[0]

def enrich_newest(entries, fetch, now, limit=3, previous=None):
    """Keep matching verified dates, then spend the same three-request budget."""
    cached = {}
    for old in previous if isinstance(previous, list) else []:
        if not isinstance(old, dict) or old.get('category') != 'polizei' or not isinstance(old.get('published'), str) or not isinstance(old.get('url'), str) or not isinstance(old.get('title'), str):
            continue
        if not re.fullmatch(r'https://www\.presseportal\.de/blaulicht/pm/110972/\d+', old.get('url', '')):
            continue
        try:
            stamp = dt.datetime.fromisoformat(old['published'].replace('Z', '+00:00'))
            if stamp.tzinfo is None or stamp > now.astimezone(dt.timezone.utc) + dt.timedelta(minutes=5):
                continue
        except (ValueError, TypeError, AttributeError):
            continue
        key = (old['url'], old.get('title'))
        if key in cached and (cached[key] is None or cached[key]['published'] != old['published']):
            cached[key] = None
        elif key not in cached:
            cached[key] = old
    checked = 0
    for entry in entries:
        if entry.get('published') is not None:
            continue
        old = cached.get((entry.get('url'), entry.get('title')))
        if old:
            entry['published'] = old['published']
            entry['publicationTimeSource'] = 'previously-verified-original-or-feed'
            # This is the saved snapshot's date, never a new original check time.
            if old.get('publicationTimeFromSnapshotAt') or old.get('retrievedAt'):
                entry['publicationTimeFromSnapshotAt'] = old.get('publicationTimeFromSnapshotAt') or old['retrievedAt']
            continue
        if checked >= limit:
            continue
        checked += 1
        try:
            entry['published'] = publication_time(fetch(entry['url']), entry['url'], now)
            entry['publicationTimeSource'] = 'official-article'
        except Exception as exc:
            print('Police publication time remains unknown:', entry['url'], type(exc).__name__)
    return entries
