"""VVS GTFS mode classification, including extended urban-rail types 400–404.

Reference: https://developers.google.com/transit/gtfs/reference/extended-route-types
The original numeric route_type is retained in every exported route.
"""
MAPPING_VERSION = 2

def classify_route(route):
    t = int(route['route_type'])
    name = route.get('route_short_name', '').strip().upper()
    if t in (0, 1) or 400 <= t <= 404 or 900 <= t <= 906:
        return 'tram'
    if t == 3 or 700 <= t <= 899:
        return 'bus'
    if t == 2 or 100 <= t <= 199:
        return 's' if t == 109 or (name.startswith('S') and name[1:].strip().isdigit()) else 'rail'
    return 'other'

def snapshot_types_current(data):
    if not isinstance(data, dict) or data.get('route_type_mapping_version') != MAPPING_VERSION:
        return False
    rows = data.get('routes')
    features = data.get('features')
    if not isinstance(rows, list) or not rows or not isinstance(features, list) or not features:
        return False
    modes = {}
    for row in rows:
        if not isinstance(row, dict) or type(row.get('route_type')) is not int or not isinstance(row.get('name'), str) or not row.get('id') or row['id'] in modes:
            return False
        mode = classify_route({'route_type': row['route_type'], 'route_short_name': row['name']})
        if row.get('kind') != mode:
            return False
        modes[row['id']] = mode
    for feature in features:
        props = feature.get('properties') if isinstance(feature, dict) else None
        if not isinstance(props, dict) or props.get('route_id') not in modes or props.get('kind') != modes[props['route_id']]:
            return False
    return True

if __name__ == '__main__':
    import json, sys
    with open(sys.argv[1], encoding='utf-8') as stream:
        data = json.load(stream)
    if not snapshot_types_current(data):
        sys.exit('VVS route-type mapping absent, outdated or inconsistent; refetch original GTFS')
    print('VVS original route types and geometry modes verified:', len(data['routes']))
