import copy
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import vrn_ems as ems

RAW = (Path(__file__).parent / 'fixtures/vrn-ems.xml').read_bytes()
AT = '2026-12-13T06:01:32+01:00'

class EMS(unittest.TestCase):
    def test_official_record_preserves_validity_and_original_clock(self):
        d = ems.parse(RAW, AT)
        self.assertEqual(d['sourceTimeLocal'], '2026-12-13T06:01:31')
        self.assertEqual(d['sourceTime'], '2026-12-13T06:01:31+01:00')
        x = d['items'][0]
        self.assertTrue(x['validityLocal'][0])
        self.assertFalse(x['gps']); self.assertIsNone(x['geometry'])
        self.assertTrue(x['sourceUrl'].startswith('https://www.vrn.de/'))
        self.assertNotIn('<div', x['text'])

    def test_metadata_only_notice_preserves_affected_services(self):
        root = ems.ET.fromstring(RAW)
        node = root.find('.//itdAdditionalTravelInformation')
        node.find('infoLink/infoLinkText').text = None
        node.find('infoLink/infoText/content').clear()
        x = ems.parse(ems.ET.tostring(root), AT)['items'][0]
        self.assertTrue(x['missingSourceText'])
        self.assertIn(x['id'], x['title'])
        self.assertEqual(x['lines'], ems.parse(RAW, AT)['items'][0]['lines'])
        self.assertEqual(x['stops'], ems.parse(RAW, AT)['items'][0]['stops'])
        self.assertIn('Originalmeldung', x['text'])

    def test_truncation_entities_wrong_root_and_duplicates_rejected(self):
        for raw in [RAW[:-15], b'<!DOCTYPE x>'+RAW, b'<html/>',
                    RAW.replace(b'</itdRequest>', RAW[RAW.index(b'<itdAdditional'):RAW.index(b'</itdRequest>')]+b'</itdRequest>')]:
            with self.subTest(raw=raw[:30]), self.assertRaises((ValueError, ems.ET.ParseError)):
                ems.parse(raw, AT)

    def test_stale_future_and_external_links_rejected(self):
        for at in ['2026-12-13T07:01:32+01:00', '2026-12-13T05:01:32+01:00']:
            with self.assertRaises(ValueError): ems.parse(RAW, at)
        with self.assertRaises(ValueError):
            ems.parse(RAW.replace(b'https://www.vrn.de/', b'https://attacker.example/'), AT)

    def test_failed_fetch_preserves_archive_bytes_and_timestamp(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder)/'archive.json'; path.write_bytes(b'{"retrievedAt":"old"}')
            with patch.object(ems.urllib.request, 'urlopen', side_effect=TimeoutError('offline')):
                self.assertFalse(ems.refresh(path))
            self.assertEqual(path.read_bytes(), b'{"retrievedAt":"old"}')

if __name__ == '__main__': unittest.main()
