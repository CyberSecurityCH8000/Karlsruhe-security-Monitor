"""Validate the public BW feed into a staging snapshot; never renew other archives."""
import argparse
import datetime as dt
import hashlib
import gzip
import json
import math
from pathlib import Path
import tempfile
import urllib.error
import urllib.request
try:
    from fetch_retry import retry_transient
except ImportError:  # imported as scripts.<module>
    from scripts.fetch_retry import retry_transient

URL = 'https://api.mobidata-bw.de/datasets/traffic/roadworks/roadworks_geojson.json'
LICENSE = 'Datenlizenz Deutschland – Namensnennung 2.0'
MAX_BYTES = 8_000_000

def instant(value):
    if not isinstance(value, str):
        raise ValueError('Missing original validity time')
    parsed = dt.datetime.fromisoformat(value.replace('Z', '+00:00'))
    if parsed.tzinfo is None:
        raise ValueError('Validity time has no offset')
    return parsed

def validate_geometry(g):
    depths = {'Point': 0, 'MultiPoint': 1, 'LineString': 1, 'MultiLineString': 2, 'Polygon': 2, 'MultiPolygon': 3}
    if not isinstance(g, dict) or g.get('type') not in depths:
        raise ValueError('Unsupported official geometry')
    def walk(c, depth):
        if not isinstance(c, list) or not c:
            raise ValueError('Empty geometry')
        if depth:
            for child in c:
                walk(child, depth - 1)
        elif len(c) < 2 or any(isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v) for v in c) or not -180 <= c[0] <= 180 or not -90 <= c[1] <= 90:
            raise ValueError('Invalid WGS84 coordinate')
    walk(g.get('coordinates'), depths[g['type']])

def normalize(raw, retrieved_at):
    instant(retrieved_at)
    if not isinstance(raw, dict) or raw.get('type') != 'FeatureCollection' or not isinstance(raw.get('features'), list) or not 1 <= len(raw['features']) <= 20000:
        raise ValueError('Missing or implausible BW collection; retain last good snapshot')
    ids = set()
    for feature in raw['features']:
        if not isinstance(feature, dict) or feature.get('type') != 'Feature':
            raise ValueError('Invalid feature')
        p = feature.get('properties')
        if not isinstance(p, dict) or not isinstance(p.get('id'), str) or not p['id'] or p['id'] in ids:
            raise ValueError('Missing or duplicate official ID')
        ids.add(p['id'])
        for field in ('description', 'street', 'direction', 'reference', 'type'):
            if not isinstance(p.get(field), str):
                raise ValueError('Invalid official text field')
        if instant(p.get('endtime')) < instant(p.get('starttime')):
            raise ValueError('Reversed validity')
        validate_geometry(feature.get('geometry'))
    # Validity dates are not publication times. Keep all original fields verbatim.
    return {'schemaVersion': 1, 'sourceId': 'bw-roads', 'sourceUrl': URL,
            'license': LICENSE, 'attribution': 'Verkehrsministerium Baden-Württemberg / MobiData BW',
            'licenseUrl': 'https://www.govdata.de/dl-de/by-2-0',
            'retrievedAt': retrieved_at, 'sourceTime': None, 'gps': False,
            'coverage': 'BW roadworks reported by the provider; no complete Germany coverage',
            'featureCount': len(ids), 'data': raw}

def refresh(output, opener=urllib.request.urlopen):
    def fetch_once():
        with opener(URL, timeout=30) as response:
            if response.status != 200:
                raise urllib.error.HTTPError(URL, response.status, 'Unexpected HTTP status', {}, None)
            if response.geturl().split('?')[0] != URL:
                raise ValueError('Unexpected HTTP redirect')
            return response.read(MAX_BYTES + 1)
    body = retry_transient(fetch_once, label='BW construction fetch')
    if len(body) > MAX_BYTES:
        raise ValueError('Oversized BW response')
    result = normalize(json.loads(body), dt.datetime.now(dt.timezone.utc).isoformat())
    result['responseSha256'] = hashlib.sha256(body).hexdigest()
    content = json.dumps(result, ensure_ascii=False, allow_nan=False).encode()
    output = Path(output)
    if output.suffix == '.gz':
        content = gzip.compress(content, mtime=0)
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=output.parent, delete=False) as staged:
        tmp = Path(staged.name)
        try:
            staged.write(content)
            staged.flush()
        except BaseException:
            tmp.unlink(missing_ok=True)
            raise
    try:
        tmp.replace(output)
    finally:
        tmp.unlink(missing_ok=True)
    return result

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path, help='Explicit staging destination; not the six-source register')
    args = parser.parse_args()
    result = refresh(args.output)
    print(json.dumps({k: result[k] for k in ('featureCount', 'retrievedAt', 'sourceTime', 'responseSha256')}))
