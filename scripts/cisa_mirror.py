"""Validate CISA's own CC0 KEV mirror before using it as a fallback.

Official documentation: https://github.com/cisagov/kev-data
No access challenge is retried or bypassed. The release clock is from CISA,
never the Git commit date or the time we downloaded the mirror.
"""
import datetime as dt
import json
import re

MIRROR = 'https://raw.githubusercontent.com/cisagov/kev-data/develop/known_exploited_vulnerabilities.json'
CANONICAL = 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json'

def release(value):
    if not isinstance(value, str):
        raise ValueError('CISA mirror missing release time')
    stamp = dt.datetime.fromisoformat(value.replace('Z', '+00:00'))
    if stamp.tzinfo is None or stamp < dt.datetime(2000, 1, 1, tzinfo=dt.timezone.utc):
        raise ValueError('CISA mirror invalid release time')
    if stamp > dt.datetime.now(dt.timezone.utc) + dt.timedelta(minutes=5):
        raise ValueError('CISA mirror future release time')
    return stamp

def collect(fetch, previous=None):
    raw = fetch(MIRROR)
    if len(raw) > 16_000_000:
        raise ValueError('CISA mirror exceeds response limit')
    data = json.loads(raw)
    if not isinstance(data, dict):
        raise ValueError('CISA mirror invalid envelope')
    rows = data.get('vulnerabilities')
    if not isinstance(rows, list) or not 1 <= len(rows) <= 10000:
        raise ValueError('CISA mirror empty or oversized catalog')
    if type(data.get('count')) is not int or data['count'] != len(rows):
        raise ValueError('CISA mirror count mismatch')
    if not isinstance(data.get('catalogVersion'), str) or not data['catalogVersion'].strip():
        raise ValueError('CISA mirror missing catalog version')
    stamp = release(data.get('dateReleased'))
    ids = set()
    for row in rows:
        if not isinstance(row, dict) or not re.fullmatch(r'CVE-[0-9]{4}-[0-9]{4,19}', str(row.get('cveID', ''))):
            raise ValueError('CISA mirror invalid CVE')
        if row['cveID'] in ids:
            raise ValueError('CISA mirror duplicate CVE')
        ids.add(row['cveID'])
        if any(not isinstance(row.get(k), str) or not row[k].strip() for k in
               ('vendorProject', 'product', 'vulnerabilityName', 'dateAdded', 'shortDescription', 'requiredAction', 'dueDate')):
            raise ValueError('CISA mirror incomplete vulnerability')
    if isinstance(previous, dict) and previous.get('sourceTime'):
        prior_stamp = release(previous['sourceTime'])
        if stamp < prior_stamp:
            raise ValueError('CISA mirror older than last confirmed catalog')
        prior_rows = previous.get('vulnerabilities')
        if stamp == prior_stamp and isinstance(prior_rows, list) and prior_rows:
            try:
                prior = {r['cveID']: r for r in prior_rows}
            except (KeyError, TypeError):
                raise ValueError('CISA previous catalog invalid')
            if prior != {r['cveID']: r for r in rows}:
                raise ValueError('CISA mirror differs at unchanged release time')
    return dict(vulnerabilities=rows, sourceTime=data['dateReleased'], dateReleased=data['dateReleased'],
                catalogVersion=data['catalogVersion'], canonicalSource=CANONICAL,
                mirrorDocumentation='https://github.com/cisagov/kev-data', license='CC0',
                scope='CISA Known Exploited Vulnerabilities, keine Feststellung lokaler Vorfälle')
