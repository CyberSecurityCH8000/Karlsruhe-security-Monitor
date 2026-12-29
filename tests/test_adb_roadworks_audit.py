import datetime as dt
import importlib.util
import tempfile
from pathlib import Path
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('adb_audit', Path(__file__).parents[1]/'scripts/audit_adb_roadworks.py')
m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
BODY = b'''<d2LogicalModel xmlns="http://datex2.eu/schema/2/2_0" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><payloadPublication><publicationTime>2026-12-29T11:00:00Z</publicationTime><situation><situationRecord id="official-1" version="2" xsi:type="MaintenanceWorks"><situationRecordVersionTime>2026-12-28T11:00:00Z</situationRecordVersionTime><validity><validityTimeSpecification><overallStartTime>2026-01-01T00:00:00Z</overallStartTime><overallEndTime>2027-01-01T00:00:00Z</overallEndTime><validPeriod><startOfPeriod>2026-12-29T00:00:00Z</startOfPeriod><recurringDayWeekMonthPeriod><applicableDay>tuesday</applicableDay></recurringDayWeekMonthPeriod></validPeriod></validityTimeSpecification></validity><groupOfLocations><gmlLineString><srsName>WGS84 EPSG 4326</srsName><posList>49.65 10.14 49.66 10.15</posList></gmlLineString></groupOfLocations></situationRecord></situation></payloadPublication></d2LogicalModel>'''
AT = '2026-12-29T11:01:00Z'

class AuditTests(unittest.TestCase):
    def test_exact_source_clocks_axis_and_recurring_validity(self):
        d = m.audit(BODY, AT)
        self.assertEqual(d['sourceTime'], '2026-12-29T11:00:00Z')
        self.assertEqual(d['latestRecordChange'], '2026-12-28T11:00:00+00:00')
        self.assertEqual(d['bboxLonLat'], [10.14, 49.65, 10.15, 49.66])
        self.assertEqual(d['validPeriods'], 1)
        self.assertFalse(d['productionFallbackIntegrated'])
        self.assertNotIn('active', d)
    def test_truncation_empty_html_and_entities_rejected(self):
        for body in [BODY[:-10], b'<html>Access denied</html>', BODY.replace(b'<situation>', b'<situation><!--').replace(b'</situation>', b'--></situation>'), b'<!DOCTYPE x>'+BODY]:
            with self.subTest(body=body[:40]), self.assertRaises((ValueError,m.ET.ParseError)):
                m.audit(body, AT)
    def test_duplicates_coordinates_crs_and_bad_clocks_rejected(self):
        rec = BODY.split(b'<situation>')[1].split(b'</situation>')[0]
        variants = [BODY.replace(b'</situation>',rec+b'</situation>'), BODY.replace(b'49.65 10.14',b'10.14 49.65'), BODY.replace(b'49.65',b'nan'), BODY.replace(b'WGS84 EPSG 4326',b'EPSG3857'), BODY.replace(b'2026-12-29T11:00:00Z',b'2026-12-30T11:00:00Z'), BODY.replace(b'2026-12-28T11:00:00Z',b'2026-12-31T11:00:00Z')]
        for body in variants:
            with self.subTest(body=body[:40]), self.assertRaises(ValueError): m.audit(body, AT)
    def test_local_truncation_does_not_change_original(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/'original.xml';p.write_bytes(BODY[:-10]);before=p.read_bytes()
            with self.assertRaises(m.ET.ParseError):m.audit_local(p,AT)
            self.assertEqual(p.read_bytes(),before)
    def test_local_size_bound_rejects_before_parse(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/'original.xml';p.write_bytes(BODY)
            with patch.object(m,'MAX_BYTES',10),self.assertRaises(ValueError):m.audit_local(p,AT)
            self.assertEqual(p.read_bytes(),BODY)

if __name__=='__main__': unittest.main()
