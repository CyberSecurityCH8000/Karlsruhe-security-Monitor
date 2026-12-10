import datetime as dt
import hashlib
import json
import pathlib
import sys
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / 'scripts'))
from vvs_snapshot_status import build_status


class SnapshotStatusTests(unittest.TestCase):
    def setUp(self):
        self.now = dt.datetime(2026, 12, 10, 23, 5, tzinfo=dt.timezone.utc)
        self.data = dict(source='VVS', routes=[{'id': 'r'}], stops=[{'name': 'Hbf'}], features=[{'type': 'Feature'}],
                         checked_service_date='20261211', active_service_count=1, active_trip_count=2,
                         retrieved_at='2026-12-10T23:01:00+00:00')

    def run_data(self):
        return build_status(json.dumps(self.data).encode(), self.now)

    def test_preserves_retrieval_and_hashes_exact_snapshot_bytes(self):
        raw = json.dumps(self.data, indent=2).encode()
        result = build_status(raw, self.now)
        self.assertEqual(result['retrievedAt'], self.data['retrieved_at'])
        self.assertEqual(result['sha256'], hashlib.sha256(raw).hexdigest())
        self.assertEqual(result['checkedServiceDate'], '20261211')

    def test_previous_berlin_day_rejected_even_if_recent(self):
        self.data['checked_service_date'] = '20261210'
        with self.assertRaises(ValueError): self.run_data()

    def test_expired_retrieval_rejected(self):
        self.data['retrieved_at'] = '2026-12-10T00:01:00+00:00'
        with self.assertRaises(ValueError): self.run_data()

    def test_future_retrieval_rejected(self):
        self.data['retrieved_at'] = '2026-12-10T23:06:00+00:00'
        with self.assertRaises(ValueError): self.run_data()

    def test_no_active_service_rejected(self):
        self.data['active_service_count'] = 0
        with self.assertRaises(ValueError): self.run_data()

    def test_missing_geometry_rejected(self):
        self.data['features'] = []
        with self.assertRaises(ValueError): self.run_data()

    def test_incomplete_json_rejected(self):
        with self.assertRaises(ValueError): build_status(b'{', self.now)


if __name__ == '__main__': unittest.main()
