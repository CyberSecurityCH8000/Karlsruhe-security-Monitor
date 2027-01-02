"""Official VRN EMS notices. Fail closed; preserve the last validated snapshot."""
import datetime as dt
import hashlib
import html
from html.parser import HTMLParser
import json
from pathlib import Path
from urllib.parse import urlparse
import urllib.request
import xml.etree.ElementTree as ET
from zoneinfo import ZoneInfo
try:
    from fetch_retry import retry_transient
except ImportError:  # imported as scripts.<module>
    from scripts.fetch_retry import retry_transient

URL = 'https://mandanten.vrn.de/std3/XML_ADDINFO_REQUEST'
LIMIT = 16_000_000

class PlainText(HTMLParser):
    def __init__(self):
        super().__init__(); self.parts = []
    def handle_data(self, data):
        self.parts.append(data)

def plain(value):
    parser = PlainText(); parser.feed(value)
    return ' '.join(html.unescape(' '.join(parser.parts)).split())

def dates(node, path):
    out = []
    for item in node.findall(path + '/itdDateTime'):
        d, t = item.find('itdDate'), item.find('itdTime')
        stamp = dt.datetime(int(d.get('year')), int(d.get('month')), int(d.get('day')),
                            int(t.get('hour')), int(t.get('minute')), int(t.get('second', '0')))
        out.append(stamp.isoformat())
    return out

def parse(raw, retrieved_at):
    if len(raw) > LIMIT or b'<!DOCTYPE' in raw.upper() or b'<!ENTITY' in raw.upper():
        raise ValueError('Unsafe or oversized EMS document')
    root = ET.fromstring(raw)
    if root.tag != 'itdRequest': raise ValueError('Unexpected EMS root')
    local = root.get('now', '')
    stamp = dt.datetime.fromisoformat(local)
    if stamp.tzinfo is not None: raise ValueError('Unexpected source clock format')
    # Service clock has no offset: retain its literal value and expose this assumption.
    source = stamp.replace(tzinfo=ZoneInfo('Europe/Berlin'))
    age = (dt.datetime.fromisoformat(retrieved_at)-source).total_seconds()
    if not -60 <= age <= 300: raise ValueError('EMS source clock stale/future')
    nodes = root.findall('.//itdAdditionalTravelInformation')
    if not 1 <= len(nodes) <= 1000: raise ValueError('Missing/excessive EMS records')
    items, ids = [], set()
    for node in nodes:
        ident = node.get('infoID', '')
        if not ident or ident in ids: raise ValueError('Missing/duplicate EMS ID')
        ids.add(ident)
        url = node.findtext('infoLink/infoLinkURL', '')
        parsed = urlparse(url)
        if parsed.scheme != 'https' or parsed.hostname not in ('www.vrn.de', 'www.bahn.de') or parsed.username:
            raise ValueError('Unexpected notice URL')
        title = plain(node.findtext('infoLink/infoLinkText', ''))
        body = plain(node.findtext('infoLink/infoText/content', ''))
        if len(body) > 50000: raise ValueError('Oversized EMS text')
        missing_source_text = not title and not body
        if not title:
            title = 'VRN-Meldung ohne Titel (' + ident + ')'
        if missing_source_text:
            body = 'Die Quelle liefert keinen Meldungstext. Bitte die verlinkte Originalmeldung prüfen.'
        lines = list(dict.fromkeys(x.get('number', '') for x in node.findall('concernedLines/line') if x.get('number')))
        stops = list(dict.fromkeys(x.get('name', '') for x in node.findall('concernedStops/stop') if x.get('name')))
        items.append(dict(id=ident, title=title, text=body, sourceUrl=url, lines=lines, stops=stops,
            stopRefs=[dict(id=x.get('stopID'),globalId=x.get('globalID'),name=x.get('name')) for x in node.findall('concernedStops/stop')],
            missingSourceText=missing_source_text, createdLocal=dates(node, 'creationTime'), publicationLocal=dates(node, 'publicationDuration'),
            validityLocal=[dates(v, '.') for v in node.findall('validityPeriod')],
            deactivated=node.get('deactivated'), valid=node.get('valid'), gps=False, geometry=None))
    return dict(schemaVersion=1, sourceUrl=URL, retrievedAt=retrieved_at, sourceTimeLocal=local,
        clockBasis='VRN service clock without offset; Europe/Berlin assumed',
        sourceTime=source.isoformat(), sourceSha256=hashlib.sha256(raw).hexdigest(),
        license='https://www.govdata.de/dl-de/by-2-0', attribution='Verkehrsverbund Rhein-Neckar GmbH',
        coverage='Only notices actually supplied by VRN EMS; no complete operator coverage or GPS', items=items)

def refresh(path=Path('traffic/vrn-ems.json')):
    try:
        def fetch_once():
            request = urllib.request.Request(URL, headers={'User-Agent':'KarlsruheSecurityMonitor/1.1 (+public-information-dashboard)'})
            with urllib.request.urlopen(request, timeout=30) as response:
                return response.read(LIMIT+1)
        raw = retry_transient(fetch_once, label='VRN EMS fetch')
        data = parse(raw, dt.datetime.now(dt.timezone.utc).isoformat())
        path.parent.mkdir(parents=True, exist_ok=True)
        tmp = path.with_suffix('.tmp'); tmp.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')))
        tmp.replace(path)
        print('VRN EMS validated:', len(data['items']), 'records; source', data['sourceTimeLocal'])
        return True
    except Exception as exc:
        print('VRN EMS failed; previous snapshot preserved:', type(exc).__name__, str(exc))
        return False

if __name__ == '__main__':
    raise SystemExit(0 if refresh() else 1)
