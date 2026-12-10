import importlib.util
import pathlib
import unittest

spec=importlib.util.spec_from_file_location('national_metadata_target',pathlib.Path(__file__).resolve().parents[1]/'scripts/refresh_national_traffic.py')
module=importlib.util.module_from_spec(spec)
try:
    spec.loader.exec_module(module)
except ModuleNotFoundError as e:
    if e.name not in ('google','google.transit','google.transit.gtfs_realtime_pb2'):
        raise
    raise unittest.SkipTest('GTFS bindings are required in national-traffic.yml')

class MetadataTests(unittest.TestCase):
    def test_exact_equipment_and_attribution_are_not_disruptions(self):
        for text in ['Klimaanlage','NIEDERFLUR','Niederflurbus, für Rollstuhlfahrer geeignet','Rollstuhlgeeignet','Solobus','Stadtbahn','Bus','Linie S3: WLAN verfügbar','Echtzeitdaten aufbereitet von GTFS.de, bereitgestellt von DELFI','Stufenloses Fahrzeug, Klimaanlage','Stufenloses Fahrzeug, WLAN, WC, Klimaanlage']:
            with self.subTest(text=text):self.assertTrue(module.is_metadata_only(text,text))

    def test_equipment_faults_and_real_changes_are_preserved(self):
        for title,body in [('Klimaanlage','Klimaanlage defekt'),('Niederflur','Aufzug außer Betrieb'),('Bus','Haltestelle entfällt wegen Bauarbeiten'),('WLAN nicht verfügbar',''),('Stufenloses Fahrzeug, WC außer Betrieb',''),('Linie S3: WLAN verfügbar','Fahrt fällt aus'),('Umstieg in Frankfurt(Main)Hbf Richtung Karlsruhe Hbf erforderlich.',''),('Neue Verkehrsführung am Dornbusch','')]:
            with self.subTest(title=title):self.assertFalse(module.is_metadata_only(title,body))

    def test_feed_build_uses_filter_and_keeps_source_clocks(self):
        feed=module.pb.FeedMessage();feed.header.gtfs_realtime_version='2.0';feed.header.timestamp=1000
        for id,title in [('meta','Klimaanlage'),('real','Umleitung wegen Bauarbeiten')]:
            e=feed.entity.add();e.id=id;e.alert.header_text.translation.add(text=title,language='de')
        d=module.build(feed,1010)
        self.assertEqual([x['id'] for x in d['items']],['real'])
        self.assertEqual(d['sourceTime'],module.iso(1000));self.assertEqual(d['retrievedAt'],module.iso(1010))

if __name__=='__main__':unittest.main()
