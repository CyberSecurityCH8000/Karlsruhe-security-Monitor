"""Derive small watchdog metadata from an actually validated VVS snapshot."""
import hashlib
import json
import pathlib
import sys

from gtfs_service_date import validate_snapshot


def build_status(raw, now=None):
    data = validate_snapshot(json.loads(raw), now)
    # Keep the original successful retrieval time, never the validator's clock.
    return {
        'schemaVersion': 1,
        'source': 'VVS',
        'snapshot': 'stuttgart-netz.json',
        'retrievedAt': data['retrieved_at'],
        'checkedServiceDate': data['checked_service_date'],
        'activeServiceCount': data['active_service_count'],
        'activeTripCount': data['active_trip_count'],
        'routes': len(data['routes']),
        'stops': len(data['stops']),
        'features': len(data['features']),
        'sha256': hashlib.sha256(raw).hexdigest(),
        'verification': 'validated-service-date-and-snapshot-at-publish; watchdog-checks-metadata-only',
    }


if __name__ == '__main__':
    source = pathlib.Path(sys.argv[1])
    target = pathlib.Path(sys.argv[2])
    status = build_status(source.read_bytes())
    temporary = target.with_suffix(target.suffix + '.tmp')
    temporary.write_text(json.dumps(status, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    temporary.replace(target)
    print('VVS metadata:', status['checkedServiceDate'], status['sha256'])
