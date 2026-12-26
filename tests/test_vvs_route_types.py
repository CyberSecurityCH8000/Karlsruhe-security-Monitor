import copy
import csv
import pathlib
import sys
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / 'scripts'))
from vvs_route_types import classify_route, snapshot_types_current, MAPPING_VERSION

class RouteTypesTests(unittest.TestCase):
    def test_actual_vvs_routes_include_fifteen_402_stadtbahn_lines(self):
        path=pathlib.Path(__file__).parent/'fixtures/vvs-route-types.csv'
        with path.open(encoding='utf-8') as stream: rows=list(csv.DictReader(stream))
        urban=[r for r in rows if r['route_type']=='402']
        self.assertEqual(len(urban),15)
        self.assertEqual({r['route_short_name'] for r in urban},{'U1','U2','U3','U4','U5','U6','U7','U8','U9','U11','U12','U13','U14','U15','U19'})
        self.assertTrue(all(classify_route(r)=='tram' for r in urban))

    def test_extended_urban_rail_is_available_in_stadtbahn_filter(self):
        for route_type in (0, 1, 400, 401, 402, 403, 404, 900, 906):
            with self.subTest(route_type=route_type):
                self.assertEqual(classify_route({'route_type': str(route_type), 'route_short_name': 'U1'}), 'tram')

    def test_bus_sbahn_rail_and_other_stay_separate(self):
        for code, name, mode in ((700,'U1','bus'),(3,'S2E','bus'),(109,'S1','s'),(2,'S62','s'),(106,'RE1','rail'),(6,'10','other'),(7,'20','other'),(405,'M1','other')):
            self.assertEqual(classify_route({'route_type': str(code), 'route_short_name': name}), mode)

    def snapshot(self):
        return {'route_type_mapping_version': MAPPING_VERSION, 'retrieved_at':'2026-12-27T00:00:00Z',
                'routes':[{'id':'original-u1','name':'U1','route_type':402,'kind':'tram'}],
                'features':[{'properties':{'route_id':'original-u1','kind':'tram'}}]}

    def test_new_mapping_checks_original_code_and_geometry_without_retiming(self):
        data=self.snapshot();before=copy.deepcopy(data)
        self.assertTrue(snapshot_types_current(data));self.assertEqual(data,before)

    def test_current_day_old_or_inconsistent_mapping_requires_real_refetch(self):
        for change in (lambda d:d.pop('route_type_mapping_version'),lambda d:d['routes'][0].pop('route_type'),lambda d:d['routes'][0].update(kind='other'),lambda d:d['features'][0]['properties'].update(kind='other'),lambda d:d['features'][0]['properties'].update(route_id='missing')):
            data=self.snapshot();change(data)
            self.assertFalse(snapshot_types_current(data))

if __name__ == '__main__':
    unittest.main()
