"""Fail-closed validation of the documented Munich WFS GeoJSON.

Request srsName=EPSG:4326; the default response is EPSG:25832.
No source modification time is inferred from WFS response timeStamp.
License: DL-DE BY 2.0; attribution: Landeshauptstadt München.
This module validates input only; it does not refresh the published archive.
"""
import datetime as dt
import json
import math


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


if __name__ == '__main__':
    import pathlib
    import sys
    result = validate(pathlib.Path(sys.argv[1]).read_bytes())
    print('Validated Munich WGS84 features:', len(result['features']))
