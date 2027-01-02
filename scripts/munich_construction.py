"""Fail-closed validation of the documented Munich WFS GeoJSON.

Request srsName=EPSG:4326; the default response is EPSG:25832.
No source modification time is inferred from WFS response timeStamp.
License: DL-DE BY 2.0; attribution: Landeshauptstadt München.
Snapshot writing is atomic and preserves the previous file on invalid input.
This module does not refresh the existing six-source construction archive.
"""
import datetime as dt
import json
import math
import gzip
import hashlib
import os
import pathlib
import tempfile
try:
    from fetch_retry import retry_transient
except ImportError:  # imported as scripts.<module>
    from scripts.fetch_retry import retry_transient


SOURCE = ('https://geoportal.muenchen.de/geoserver/mor_wfs/ows?service=WFS&'
          'version=1.1.0&request=GetFeature&typeName=mor_wfs:baustellen_opendata&'
          'outputFormat=application/json&srsName=EPSG:4326')


def validate(raw):
    if not isinstance(raw, bytes) or len(raw) > 15_000_000:
        raise ValueError('Invalid or oversized WFS response')
    data = json.loads(raw)
    if not isinstance(data, dict) or data.get('type') != 'FeatureCollection':
        raise ValueError('Expected FeatureCollection')
    if data.get('crs', {}).get('properties', {}).get('name') != 'urn:ogc:def:crs:EPSG::4326':
        raise ValueError('Expected explicit WGS84 response')
    features = data.get('features')
    if not isinstance(features, list) or not 1 <= len(features) <= 20000:
        raise ValueError('Empty or oversized feature collection')
    for key in ('numberMatched', 'numberReturned', 'totalFeatures'):
        if type(data.get(key)) is not int or data[key] != len(features):
            raise ValueError('Incomplete WFS response')
    ids = set()
    for feature in features:
        if not isinstance(feature, dict) or feature.get('type') != 'Feature':
            raise ValueError('Invalid feature')
        identity = feature.get('id')
        if not isinstance(identity, str) or not identity or identity in ids:
            raise ValueError('Missing or duplicate response ID')
        ids.add(identity)
        geom = feature.get('geometry')
        if not isinstance(geom, dict) or geom.get('type') not in ('Polygon', 'MultiPolygon'):
            raise ValueError('Missing or unsupported official geometry')
        polygons = [geom.get('coordinates')] if geom['type'] == 'Polygon' else geom.get('coordinates')
        if not isinstance(polygons, list) or not polygons:
            raise ValueError('Empty geometry')
        for polygon in polygons:
            if not isinstance(polygon, list) or not polygon:
                raise ValueError('Empty polygon')
            for ring in polygon:
                if not isinstance(ring, list) or len(ring) < 4 or ring[0] != ring[-1]:
                    raise ValueError('Unclosed or short ring')
                for point in ring:
                    if not isinstance(point, list) or len(point) != 2 or any(type(v) not in (int, float) or not math.isfinite(v) for v in point):
                        raise ValueError('Invalid coordinate')
                    if not 11 <= point[0] <= 12.2 or not 47.7 <= point[1] <= 48.6:
                        raise ValueError('Coordinate outside Munich validation envelope')
        props = feature.get('properties')
        if not isinstance(props, dict):
            raise ValueError('Missing properties')
        # The real feed has null street labels; preserve them, never infer an address.
        if props.get('strasse_hausnr') is not None and not isinstance(props['strasse_hausnr'], str):
            raise ValueError('Invalid street label')
        for key in ('beginn_datum_kombiniert', 'ende_datum_kombiniert'):
            value = props.get(key)
            if not isinstance(value, str):
                raise ValueError('Missing source validity')
            if key == 'beginn_datum_kombiniert' and value == 'Beginn vor mehr als einem Jahr':
                continue  # Official imprecise start; never turn into a calculated date.
            formats = ('%d.%m.%Y', '%d.%m.%Y %H:%M')
            matched = False
            for fmt in formats:
                try:
                    day = dt.datetime.strptime(value, fmt)
                    matched = day.strftime(fmt) == value
                except ValueError:
                    continue
                if matched:
                    break
            if not matched:
                raise ValueError('Invalid source validity')
    # Response IDs are validated within this response, not claimed stable over time.
    return data


def canonical(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True,
                      separators=(',', ':'), allow_nan=False).encode('utf-8')


def snapshot(raw, retrieved_at):
    # Caller must pass the actual completed-fetch time, never processing time.
    if not isinstance(retrieved_at, dt.datetime) or retrieved_at.utcoffset() is None:
        raise ValueError('Actual timezone-aware retrieval time required')
    if retrieved_at > dt.datetime.now(dt.timezone.utc) + dt.timedelta(seconds=60):
        raise ValueError('Future retrieval time')
    data = validate(raw)
    records = []
    for feature in data['features']:
        # Response IDs are enumeration, not enduring construction-project IDs.
        content = {'geometry': feature['geometry'], 'properties': feature['properties']}
        records.append({'contentId': hashlib.sha256(canonical(content)).hexdigest(),
                        'sourceResponseId': feature['id'], **content})
    records.sort(key=lambda item: (item['contentId'], item['sourceResponseId']))
    # Retain identical records and their multiplicity; never silently deduplicate.
    fingerprint = hashlib.sha256(canonical(sorted(item['contentId'] for item in records))).hexdigest()
    return {'schemaVersion': 1, 'source': SOURCE, 'sourceTime': None,
            'retrievedAt': retrieved_at.astimezone(dt.timezone.utc).isoformat(),
            'responseGeneratedAt': data.get('timeStamp'),
            'rawSha256': hashlib.sha256(raw).hexdigest(), 'contentSha256': fingerprint,
            'identityBasis': 'content hash; changes are not linked to an enduring project ID',
            'license': 'DL-DE BY 2.0', 'licenseUrl': 'https://www.govdata.de/dl-de/by-2-0',
            'attribution': 'Landeshauptstadt München – opendata.muenchen.de',
            'scope': 'München: kommende vier Wochen; Baustellen vor allem Innenstadt und Hauptstraßen, sonst teilweise; temporäre Haltverbote stadtweit. Keine GPS-Daten.',
            'sourceTimeNote': 'Keine bestätigte Änderungszeit; WFS timeStamp ist nur Antworterzeugung.',
            'count': len(records), 'records': records}


def write_snapshot(raw, destination, retrieved_at):
    result = snapshot(raw, retrieved_at)  # Validate everything before touching the archive.
    encoded = gzip.compress(canonical(result), mtime=0)
    destination = pathlib.Path(destination)
    destination.parent.mkdir(parents=True, exist_ok=True)
    temporary = None
    try:
        with tempfile.NamedTemporaryFile(dir=destination.parent, delete=False) as handle:
            temporary = handle.name
            handle.write(encoded)
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(temporary, destination)
    finally:
        if temporary and os.path.exists(temporary):
            os.unlink(temporary)
    return result


def refresh(destination, sleeper=None):
    import urllib.request
    destination = pathlib.Path(destination)
    # Existing hourly job may run more often; avoid repeated large downloads.
    if destination.exists():
        try:
            old = json.loads(gzip.decompress(destination.read_bytes()))
            stamp = dt.datetime.fromisoformat(old['retrievedAt'])
            age = (dt.datetime.now(dt.timezone.utc) - stamp).total_seconds()
            records = old['records']
            hashes = [hashlib.sha256(canonical({'geometry': r['geometry'], 'properties': r['properties']})).hexdigest() for r in records]
            assert old['schemaVersion'] == 1 and old['source'] == SOURCE
            assert old['count'] == len(records) and len(records) > 0
            assert hashes == [r['contentId'] for r in records]
            assert old['contentSha256'] == hashlib.sha256(canonical(sorted(hashes))).hexdigest()
            if 0 <= age < 3600:
                return old
        except (ValueError, KeyError, TypeError, AssertionError, OSError):
            pass  # Corrupt/unverifiable cache never suppresses a real fetch.
    import urllib.error
    def fetch_once():
        with urllib.request.urlopen(SOURCE, timeout=30) as response:
            if response.status != 200:
                raise urllib.error.HTTPError(SOURCE, response.status, 'Munich WFS HTTP failure', {}, None)
            raw = response.read(15_000_001)
        # Validate inside the retry: a truncated or garbled WFS body is a
        # transient transport artefact, not a content decision. A source
        # that keeps failing validation still raises after the last attempt,
        # so the alarm behaviour is unchanged.
        validate(raw)
        return raw
    retry_kwargs = {'sleeper': sleeper} if sleeper is not None else {}
    raw = retry_transient(fetch_once, attempts=5, delays=(2, 5, 10, 20),
                          label='Munich WFS fetch', retry_on=(ValueError,),
                          **retry_kwargs)
    retrieved_at = dt.datetime.now(dt.timezone.utc)
    return write_snapshot(raw, destination, retrieved_at)


if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input', type=pathlib.Path, nargs='?')
    parser.add_argument('--output', type=pathlib.Path)
    parser.add_argument('--fetch', action='store_true', help='Fetch official WFS at most hourly')
    parser.add_argument('--retrieved-at', type=dt.datetime.fromisoformat,
                        help='Actual completed-fetch timestamp, including timezone')
    args = parser.parse_args()
    if args.fetch:
        if not args.output or args.input or args.retrieved_at:
            parser.error('--fetch requires --output only')
        result = refresh(args.output)
        print('Munich snapshot:', result['count'], result['retrievedAt'], result['contentSha256'])
        raise SystemExit(0)
    if not args.input:
        parser.error('input or --fetch required')
    raw = args.input.read_bytes()
    if args.output:
        result = write_snapshot(raw, args.output, args.retrieved_at)
        print('Saved Munich WGS84 records:', result['count'], result['contentSha256'])
    else:
        print('Validated Munich WGS84 features:', len(validate(raw)['features']))
