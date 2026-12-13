"""Read-only BMEIA source qualification. Not connected to production or push.

Austrian classifications are independent of AA/EDA. An unknown publication time
must remain unknown. This parser never evaluates JavaScript from the source.
"""
import datetime as dt
import hashlib
import json
import re
from urllib.parse import urljoin, urlsplit

SOURCE = 'https://www.bmeia.gv.at/reise-services/reisewarnungen'
MARKER = 'var bmeiaCountrySecurityInfos = '
LIMIT = 4_000_000

def parse(raw, retrieved_at):
    if len(raw) > LIMIT: raise ValueError('BMEIA document exceeds bound')
    at = dt.datetime.fromisoformat(retrieved_at)
    if at.tzinfo is None: raise ValueError('Retrieval timezone required')
    text = raw.decode('utf-8-sig')
    if text.count(MARKER) != 1: raise ValueError('Missing/ambiguous country dataset')
    tail = text.split(MARKER, 1)[1]
    data, end = json.JSONDecoder().raw_decode(tail)
    if not tail[end:].lstrip().startswith(';'): raise ValueError('Unterminated dataset')
    if not isinstance(data, dict) or not 1 <= len(data) <= 300:
        raise ValueError('Missing/excessive countries')
    items = []
    for code, row in sorted(data.items()):
        if (code != '0' and not re.fullmatch('[A-Z]{2}', code)) or not isinstance(row, dict):
            raise ValueError('Invalid country record')
        level, partial = row.get('security'), row.get('securityPartial')
        if type(level) is not int or level not in (1, 2, 3, 4) or type(partial) is not int or partial not in (0, 1):
            raise ValueError('Unknown Austrian classification')
        name, path = row.get('title'), row.get('link')
        if not isinstance(name, str) or not name.strip() or len(name) > 200 or not isinstance(path, str):
            raise ValueError('Missing country name/link')
        if not re.fullmatch(r'/reise-services/reiseinformation/land/[a-z0-9-]+', path):
            raise ValueError('Unexpected country path')
        url = urljoin(SOURCE, path)
        if urlsplit(url).hostname != 'www.bmeia.gv.at': raise ValueError('Foreign source')
        items.append(dict(sourceId=code, countryCode=code if code != '0' else None, countryName=name, austrianSecurityLevel=level,
                          partialRegion=bool(partial), sourceUrl=url, sourceTime=None))
    return dict(schemaVersion=1, qualificationOnly=True, authority='BMEIA Austria', source=SOURCE,
                retrievedAt=retrieved_at, sourceTime=None, sourceTimeNote='Publication/update time not supplied in country dataset',
                sha256=hashlib.sha256(raw).hexdigest(), license='Not established; extracted factual fields only',
                scope='Only country records actually supplied by BMEIA; not German AA or Swiss EDA advice',
                productionIntegration=False, pushEnabled=False, items=items)
