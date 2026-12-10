import gzip
import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import time
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('national', Path(__file__).parents[1] / 'scripts/refresh_national_traffic.py')
m = importlib.util.module_from_spec(spec)
try:
    spec.loader.exec_module(m)
except ModuleNotFoundError as e:
    if e.name not in ('google', 'google.transit', 'google.transit.gtfs_realtime_pb2'):
        raise
    raise unittest.SkipTest('GTFS bindings are installed and required in national-traffic.yml')


class Publication(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.out = Path(self.tmp.name) / 'national-alerts.json.gz'
        self.status = Path(self.tmp.name) / 'national-source-status.json'
        self.feed = m.pb.FeedMessage()
        self.feed.header.gtfs_realtime_version = '2.0'
        self.feed.header.timestamp = int(time.time()) - 10
        e = self.feed.entity.add()
        e.id = 'official-alert'
        e.alert.header_text.translation.add(text='Sperrung', language='de')

    def run_main(self, error=None):
        from io import BytesIO
        with patch.object(m, 'OUT', self.out), patch.object(m, 'STATUS', self.status), patch.object(m, 'urlopen', side_effect=error, return_value=BytesIO(self.feed.SerializeToString())):
            m.main()

    def test_decoded_clocks_count_and_exact_compressed_hash(self):
        self.run_main()
        raw = self.out.read_bytes()
        d = json.loads(gzip.decompress(raw))
        s = json.loads(self.status.read_text())
        self.assertEqual(s['sha256'], hashlib.sha256(raw).hexdigest())
        self.assertEqual(s['sourceTime'], d['sourceTime'])
        self.assertEqual(s['retrievedAt'], d['retrievedAt'])
        self.assertEqual(s['items'], len(d['items']))
        self.assertIn('metadata only', s['verification'])

    def test_failed_fetch_preserves_both_files(self):
        self.run_main()
        before = (self.out.read_bytes(), self.status.read_bytes())
        with self.assertRaises(OSError):
            self.run_main(OSError('upstream unavailable'))
        self.assertEqual(before, (self.out.read_bytes(), self.status.read_bytes()))

    def test_stale_feed_never_refreshes_watchdog_clock(self):
        self.run_main()
        before = (self.out.read_bytes(), self.status.read_bytes())
        self.feed.header.timestamp -= 2000
        with self.assertRaises(ValueError):
            self.run_main()
        self.assertEqual(before, (self.out.read_bytes(), self.status.read_bytes()))

    def test_regression_preserves_both_files(self):
        self.run_main()
        before = (self.out.read_bytes(), self.status.read_bytes())
        self.feed.header.timestamp -= 5
        with self.assertRaises(ValueError):
            self.run_main()
        self.assertEqual(before, (self.out.read_bytes(), self.status.read_bytes()))


if __name__ == '__main__':
    unittest.main()
