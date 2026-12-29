"""Bounded preflight for the documented MIA short-term DATEX feed.

This produces diagnostics only: no app export, no replacement of the older
six-source archive and no assertion that reuse conditions are fully approved.
Preserve recurring validity instead of treating overallStart/End as live state.
"""
import argparse
import datetime as dt
import hashlib
import json
import math
from pathlib import Path
import xml.etree.ElementTree as ET

SOURCE = 'https://api.mobidata-bw.de/datasets/traffic/roadworks/roadworks_adb_short_term.datex2.xml'
DOCUMENTATION = 'https://api.mobidata-bw.de/'
OFFER = 'https://mobilithek.info/offers/641235133820284928'
NS = {'d': 'http://datex2.eu/schema/2/2_0'}
MAX_BYTES = 64_000_000


def instant(value):
    if not isinstance(value, str):
        raise ValueError('Missing source timestamp')
    result = dt.datetime.fromisoformat(value.replace('Z', '+00:00'))
    if result.tzinfo is None:
        raise ValueError('Source timestamp without offset')
    return result


def audit(body, retrieved_at):
    if not isinstance(body, bytes) or len(body) > MAX_BYTES:
        raise ValueError('Invalid or oversized source body')
    if b'<!DOCTYPE' in body.upper() or b'<!ENTITY' in body.upper():
        raise ValueError('DTD/entities are not accepted')
    at = instant(retrieved_at)
    root = ET.fromstring(body)  # Requires the complete closing document, never a prefix.
    if root.tag != '{' + NS['d'] + '}d2LogicalModel':
        raise ValueError('Unexpected DATEX namespace/root')
    publications = root.findall('d:payloadPublication', NS)
    if len(publications) != 1:
        raise ValueError('Expected exactly one publication')
    publication = publications[0]
    published = publication.findtext('d:publicationTime', namespaces=NS)
    source_at = instant(published)
    if source_at > at + dt.timedelta(minutes=1):
        raise ValueError('Future source publication')
    records = publication.findall('.//d:situationRecord', NS)
    if not 1 <= len(records) <= 20000:
        raise ValueError('Empty or oversized record set')
    ids = set()
    count_points = 0
    periods = 0
    record_types = {}
    bbox = [180.0, 90.0, -180.0, -90.0]
    newest = None
    for record in records:
        record_id = record.get('id')
        if not record_id or record_id in ids or not record.get('version'):
            raise ValueError('Missing or duplicate record identity/version')
        ids.add(record_id)
        changed = instant(record.findtext('d:situationRecordVersionTime', namespaces=NS))
        if changed > source_at + dt.timedelta(minutes=1):
            raise ValueError('Record newer than publication')
        newest = changed if newest is None else max(newest, changed)
        validity = record.find('d:validity', NS)
        if validity is None or validity.find('d:validityTimeSpecification', NS) is None:
            raise ValueError('Missing original validity specification')
        spec = validity.find('d:validityTimeSpecification', NS)
        start = instant(spec.findtext('d:overallStartTime', namespaces=NS))
        end_text = spec.findtext('d:overallEndTime', namespaces=NS)
        if end_text is not None and instant(end_text) < start:
            raise ValueError('Reversed overall validity')
        # Count, do not flatten, infer current activity or discard recurring periods.
        periods += len(spec.findall('d:validPeriod', NS))
        lines = record.findall('.//d:gmlLineString', NS)
        if not lines:
            raise ValueError('No verified original line geometry')
        for line in lines:
            if line.findtext('d:srsName', namespaces=NS) != 'WGS84 EPSG 4326':
                raise ValueError('Unsupported original CRS')
            points = [float(v) for v in (line.findtext('d:posList', namespaces=NS) or '').split()]
            if len(points) < 4 or len(points) % 2 or not all(math.isfinite(v) for v in points):
                raise ValueError('Invalid original position list')
            # This feed declares EPSG4326 and supplies latitude,longitude pairs.
            # Germany bounds also detect an accidentally reversed axis order.
            for lat, lon in zip(points[::2], points[1::2]):
                if not 47 <= lat <= 56 or not 5 <= lon <= 16:
                    raise ValueError('Coordinate outside documented Germany/axis bounds')
                bbox = [min(bbox[0], lon), min(bbox[1], lat), max(bbox[2], lon), max(bbox[3], lat)]
                count_points += 1
        typ = record.get('{http://www.w3.org/2001/XMLSchema-instance}type', 'unknown')
        record_types[typ] = record_types.get(typ, 0) + 1
    return {'schemaVersion': 1, 'source': SOURCE, 'documentation': DOCUMENTATION,
            'offer': OFFER, 'retrievedAt': retrieved_at, 'sourceTime': published,
            'latestRecordChange': newest.isoformat(), 'responseSha256': hashlib.sha256(body).hexdigest(),
            'responseBytes': len(body), 'records': len(records), 'validPeriods': periods,
            'geometryPoints': count_points, 'bboxLonLat': bbox, 'recordTypes': record_types,
            'reuseStatus': 'mobilithek-api-approval-required-republisher-reuse-scope-unconfirmed',
            'productionFallbackIntegrated': False}


def audit_local(path, retrieved_at):
    """Inspect an authorized local original; no outbound request or app writes."""
    path = Path(path)
    if path.stat().st_size > MAX_BYTES:
        raise ValueError('Local source exceeds audit bound')
    with path.open('rb') as original:
        body = original.read(MAX_BYTES + 1)
    return audit(body, retrieved_at)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--input', type=Path, required=True, help='Authorized complete original XML already held locally')
    parser.add_argument('--retrieved-at', required=True, help='Actual original fetch time; never invent a fresh time')
    args = parser.parse_args()
    print(json.dumps(audit_local(args.input, args.retrieved_at), ensure_ascii=False, indent=2))
