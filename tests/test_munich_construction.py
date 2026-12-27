import copy
import json
import unittest
from scripts.munich_construction import validate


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

    def test_html_error(self):
        with self.assertRaises(ValueError): validate(b'<html>Unavailable</html>')


if __name__ == '__main__': unittest.main()
