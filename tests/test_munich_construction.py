import copy
import json
import unittest
import datetime as dt
import gzip
import pathlib
import tempfile
from unittest.mock import patch
from scripts.munich_construction import validate, snapshot as make_snapshot, write_snapshot as save_snapshot, refresh

FETCHED = dt.datetime(2026, 12, 27, 14, 0, tzinfo=dt.timezone.utc)

def snapshot(raw):
    return make_snapshot(raw, FETCHED)

def write_snapshot(raw, path):
    return save_snapshot(raw, path, FETCHED)


class MunichValidation(unittest.TestCase):
    def setUp(self):
        self.data = {'type': 'FeatureCollection', 'crs': {'properties': {'name': 'urn:ogc:def:crs:EPSG::4326'}},
                     'numberMatched': 1, 'numberReturned': 1, 'totalFeatures': 1,
                     'features': [{'type': 'Feature', 'id': 'example.1',
                         'geometry': {'type': 'Polygon', 'coordinates': [[[11.5, 48.1], [11.6, 48.1], [11.6, 48.2], [11.5, 48.1]]]},
                         'properties': {'strasse_hausnr': 'Teststraße', 'beginn_datum_kombiniert': '01.12.2026', 'ende_datum_kombiniert': '31.12.2026'}}]}

    def check(self, data):
        return validate(json.dumps(data).encode())

    def test_preserves_original_and_does_not_invent_source_time(self):
        original = copy.deepcopy(self.data)
        self.assertEqual(self.check(self.data), original)
        self.assertNotIn('sourceTime', self.check(self.data))

    def test_partial(self):
        self.data['numberMatched'] = 2
        with self.assertRaises(ValueError): self.check(self.data)

    def test_imprecise_start_remains_imprecise(self):
        value = 'Beginn vor mehr als einem Jahr'
        self.data['features'][0]['properties']['beginn_datum_kombiniert'] = value
        self.assertEqual(self.check(self.data)['features'][0]['properties']['beginn_datum_kombiniert'], value)

    def test_missing_street_is_preserved_as_unknown(self):
        self.data['features'][0]['properties']['strasse_hausnr'] = None
        self.assertIsNone(self.check(self.data)['features'][0]['properties']['strasse_hausnr'])

    def test_explicit_local_time_preserved_without_invented_timezone(self):
        value = '31.12.2026 23:59'
        self.data['features'][0]['properties']['ende_datum_kombiniert'] = value
        self.assertEqual(self.check(self.data)['features'][0]['properties']['ende_datum_kombiniert'], value)

    def test_default_projected_crs_rejected(self):
        self.data['crs']['properties']['name'] = 'urn:ogc:def:crs:EPSG::25832'
        with self.assertRaises(ValueError): self.check(self.data)

    def test_swapped_coordinates(self):
        self.data['features'][0]['geometry']['coordinates'][0][0] = [48.1, 11.5]
        with self.assertRaises(ValueError): self.check(self.data)

    def test_unclosed_geometry(self):
        self.data['features'][0]['geometry']['coordinates'][0][-1] = [11.51, 48.1]
        with self.assertRaises(ValueError): self.check(self.data)

    def test_impossible_date(self):
        self.data['features'][0]['properties']['ende_datum_kombiniert'] = '31.02.2026'
        with self.assertRaises(ValueError): self.check(self.data)

    def test_duplicate(self):
        self.data['features'] *= 2
        self.data.update(numberMatched=2, numberReturned=2, totalFeatures=2)
        with self.assertRaises(ValueError): self.check(self.data)

    def test_retrieval_time_must_be_explicit_and_aware(self):
        raw = json.dumps(self.data).encode()
        for invalid in (None, dt.datetime(2026, 12, 27), dt.datetime.now(dt.timezone.utc) + dt.timedelta(days=1)):
            with self.assertRaises(ValueError): make_snapshot(raw, invalid)
        self.assertEqual(snapshot(raw)['retrievedAt'], FETCHED.isoformat())

    def test_refresh_throttles_and_keeps_real_retrieval_time(self):
        with tempfile.TemporaryDirectory() as folder:
            path = pathlib.Path(folder) / 'snapshot.gz'
            now = dt.datetime.now(dt.timezone.utc)
            saved = save_snapshot(json.dumps(self.data).encode(), path, now)
            with patch('urllib.request.urlopen', side_effect=AssertionError('unexpected network')):
                self.assertEqual(refresh(path), saved)

    def test_failed_fetch_preserves_stale_archive(self):
        with tempfile.TemporaryDirectory() as folder:
            path = pathlib.Path(folder) / 'snapshot.gz'
            save_snapshot(json.dumps(self.data).encode(), path, dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=2))
            before = path.read_bytes()
            with patch('urllib.request.urlopen', side_effect=OSError('upstream unavailable')):
                with self.assertRaises(OSError): refresh(path)
            self.assertEqual(path.read_bytes(), before)

    def test_refresh_retries_invalid_wfs_body_then_succeeds(self):
        bodies = [b'<html>Unavailable</html>', json.dumps(self.data).encode()]
        class Response:
            status = 200
            def __enter__(self): return self
            def __exit__(self, *args): return False
            def read(self, limit): return bodies.pop(0)
        with tempfile.TemporaryDirectory() as folder:
            path = pathlib.Path(folder) / 'snapshot.gz'
            with patch('urllib.request.urlopen', side_effect=lambda *a, **k: Response()):
                result = refresh(path, sleeper=lambda _: None)
            self.assertEqual(result['count'], 1)
            self.assertEqual(bodies, [])

    def test_refresh_persistent_invalid_wfs_body_still_raises_and_preserves(self):
        class Response:
            status = 200
            def __enter__(self): return self
            def __exit__(self, *args): return False
            def read(self, limit): return b'<html>Unavailable</html>'
        with tempfile.TemporaryDirectory() as folder:
            path = pathlib.Path(folder) / 'snapshot.gz'
            save_snapshot(json.dumps(self.data).encode(), path,
                          dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=2))
            before = path.read_bytes()
            with patch('urllib.request.urlopen', side_effect=lambda *a, **k: Response()):
                with self.assertRaises(ValueError): refresh(path, sleeper=lambda _: None)
            self.assertEqual(path.read_bytes(), before)

    def test_html_error(self):
        with self.assertRaises(ValueError): validate(b'<html>Unavailable</html>')

    def test_content_identity_ignores_response_renumbering(self):
        other = copy.deepcopy(self.data['features'][0])
        other['id'] = 'example.2'
        other['properties']['strasse_hausnr'] = 'Andere Straße'
        self.data['features'].append(other)
        self.data.update(numberMatched=2, numberReturned=2, totalFeatures=2)
        before = snapshot(json.dumps(self.data).encode())
        self.data['features'].reverse()
        for index, feature in enumerate(self.data['features']): feature['id'] = str(index)
        after = snapshot(json.dumps(self.data).encode())
        self.assertEqual(before['contentSha256'], after['contentSha256'])
        self.assertEqual([r['contentId'] for r in before['records']], [r['contentId'] for r in after['records']])

    def test_changed_content_changes_fingerprint(self):
        before = snapshot(json.dumps(self.data).encode())
        self.data['features'][0]['properties']['beschreibung'] = 'Geänderte Einschränkung'
        self.assertNotEqual(before['contentSha256'], snapshot(json.dumps(self.data).encode())['contentSha256'])

    def test_identical_contents_keep_multiplicity(self):
        before = snapshot(json.dumps(self.data).encode())
        other = copy.deepcopy(self.data['features'][0]); other['id'] = 'example.2'
        self.data['features'].append(other)
        self.data.update(numberMatched=2, numberReturned=2, totalFeatures=2)
        after = snapshot(json.dumps(self.data).encode())
        self.assertEqual(after['count'], 2)
        self.assertEqual(after['records'][0]['contentId'], after['records'][1]['contentId'])
        self.assertNotEqual(before['contentSha256'], after['contentSha256'])

    def test_response_generation_is_not_source_modification(self):
        self.data['timeStamp'] = '2026-12-27T14:00:00Z'
        result = snapshot(json.dumps(self.data).encode())
        self.assertIsNone(result['sourceTime'])
        self.assertEqual(result['responseGeneratedAt'], self.data['timeStamp'])

    def test_atomic_archive_survives_invalid_response(self):
        with tempfile.TemporaryDirectory() as folder:
            path = pathlib.Path(folder) / 'munich.json.gz'
            result = write_snapshot(json.dumps(self.data).encode(), path)
            before = path.read_bytes()
            self.assertEqual(json.loads(gzip.decompress(before)), result)
            for bad in (b'<html>Unavailable</html>', b'{"features":[]}'):
                with self.assertRaises(ValueError): write_snapshot(bad, path)
                self.assertEqual(path.read_bytes(), before)
            self.assertEqual(list(path.parent.iterdir()), [path])


if __name__ == '__main__': unittest.main()
