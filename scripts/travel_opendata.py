"""AA OpenData fallback: complete, validated country details or no replacement.

Only documented public endpoints are used. Provider HTML is retained as data,
never executed. Missing/challenge/empty/partial responses fail closed.
"""
import concurrent.futures
import datetime as dt
import json
import re

SOURCE = 'https://www.auswaertiges-amt.de/opendata/travelwarning'
TERMS = 'https://www.auswaertiges-amt.de/de/service/opendata/open-data-schnittstelle-736118'
FIELDS = ('lastModified', 'effective', 'title', 'countryCode', 'iso3CountryCode',
          'countryName', 'warning', 'partialWarning', 'situationWarning', 'situationPartWarning')
FLAGS = ('warning', 'partialWarning', 'situationWarning', 'situationPartWarning')

def stamp(value, *, future=False):
    if type(value) is not int or value < 946684800:
        raise ValueError('AA invalid source timestamp')
    parsed = dt.datetime.fromtimestamp(value, dt.timezone.utc)
    if not future and parsed > dt.datetime.now(dt.timezone.utc) + dt.timedelta(minutes=5):
        raise ValueError('AA future modification timestamp')
    return parsed.isoformat()

def envelope(raw):
    if len(raw) > 2_000_000:
        raise ValueError('AA response exceeds detail/index limit')
    obj = json.loads(raw)
    if not isinstance(obj, dict) or not isinstance(obj.get('response'), dict) or not obj['response']:
        raise ValueError('AA empty/disabled or invalid response')
    return obj['response']

def metadata(row):
    if not isinstance(row, dict) or any(k not in row for k in FIELDS):
        raise ValueError('AA incomplete country metadata')
    if any(type(row[k]) is not bool for k in FLAGS):
        raise ValueError('AA invalid warning flags')
    if any(not isinstance(row[k], str) or not row[k].strip() for k in ('title','countryName')):
        raise ValueError('AA missing country/title')
    if not isinstance(row['countryCode'],str) or not re.fullmatch('[A-Z]{2}',row['countryCode']):
        raise ValueError('AA invalid country code')
    if not isinstance(row['iso3CountryCode'],str) or not re.fullmatch('[A-Z]{3}',row['iso3CountryCode']):
        raise ValueError('AA invalid ISO3 code')
    stamp(row['lastModified']); stamp(row['effective'], future=True)
    return {k:row[k] for k in FIELDS}

def detail(row, expected):
    actual, listed = metadata(row), metadata(expected)
    # Dominica's directory label includes its title; the detail's name does not.
    # Identity is verified by both ISO codes. All safety/version fields must match.
    different = [k for k in FIELDS if k != 'countryName' and actual[k] != listed[k]]
    if different:
        raise ValueError('AA index/detail version mismatch: '+','.join(different))
    if any(not isinstance(row.get(k),str) or not row[k].strip() for k in ('content','disclaimer','lastChanges')):
        raise ValueError('AA incomplete country text/disclaimer')
    return row

def collect(fetch, previous=None):
    index = envelope(fetch(SOURCE))
    if any(k not in ('lastModified','contentList') and not re.fullmatch('[1-9][0-9]*',k) for k in index):
        raise ValueError('AA unexpected index keys')
    countries = {k:v for k,v in index.items() if k not in ('lastModified','contentList')}
    listed = index.get('contentList')
    if not isinstance(listed,list) or len(listed) != len(set(listed)) or set(listed) != set(countries):
        raise ValueError('AA contentList/directory mismatch')
    # The observed official directory contains 200 countries/territories.
    # Refuse a truncated page; every listed ID must also yield its full detail.
    if not 150 <= len(countries) <= 300:
        raise ValueError('AA incomplete or oversized country directory')
    for row in countries.values(): metadata(row)
    if len({r['countryCode'] for r in countries.values()}) != len(countries):
        raise ValueError('AA duplicate country code')
    index_time = stamp(index.get('lastModified'))
    cached = {}
    if isinstance(previous,dict) and previous.get('type') == 'complete_official_country_details':
        cached = {r.get('id'):r for r in previous.get('updates',[]) if isinstance(r,dict)}
    rows = {}; pending = []
    prior_directory = previous.get('directoryMetadata', {}) if isinstance(previous, dict) else {}
    for key, expected in countries.items():
        try:
            rows[key] = detail(cached[key], expected)
            # Directory and detail countryName may legitimately differ. Track
            # directory metadata separately so a name-only change is fetched
            # once, without re-fetching permanently different labels every run.
            baseline = prior_directory.get(key, metadata(cached[key]))
            if baseline != metadata(expected):
                pending.append(key)
        except (KeyError,ValueError,TypeError): pending.append(key)
    def load(key):
        response = envelope(fetch(SOURCE+'/'+key))
        if set(response) != {key,'contentList'} or response['contentList'] != [key]:
            raise ValueError('AA unexpected detail ID/envelope')
        return key, detail(response[key], countries[key])
    # Bounded batches stop after the first failed batch, including access challenges.
    # Unchanged, validated country texts are reused; no 200-country burst every 15 min.
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        for start in range(0,len(pending),4):
            rows.update(pool.map(load,pending[start:start+4]))
    updates = []
    for key,row in rows.items():
        updates.append(dict(row, id=key, url=SOURCE+'/'+key,
                            published=stamp(row['effective'],future=True),
                            sourceTime=stamp(row['lastModified'])))
    updates.sort(key=lambda r:(r['lastModified'],r['id']),reverse=True)
    if len(updates) != len(countries) or sum(len(r['content']) for r in updates) > 24_000_000:
        raise ValueError('AA incomplete or oversized detail collection')
    return dict(updates=updates, type='complete_official_country_details',
                directoryMetadata={key:metadata(row) for key,row in countries.items()},
                countryCount=len(updates), sourceTime=stamp(max(r['lastModified'] for r in updates)),
                indexSourceTime=index_time, source=SOURCE, terms=TERMS,
                attribution='Auswärtiges Amt',
                scope='Alle im aktuellen amtlichen OpenData-Verzeichnis enthaltenen Länder und Gebiete; vollständige Originaltexte, keine Garantie weltweiter Vollständigkeit')
