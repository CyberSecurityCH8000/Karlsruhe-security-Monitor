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

def enrich_newest(entries, fetch, now, limit=3):
    """At most three missing timestamps; failed details stay explicitly unknown."""
    checked = 0
    for entry in entries:
        if entry.get('published') is not None:
            continue
        if checked >= limit:
            break
        checked += 1
        try:
            entry['published'] = publication_time(fetch(entry['url']), entry['url'], now)
        except Exception as exc:
            print('Police publication time remains unknown:', entry['url'], type(exc).__name__)
    return entries
