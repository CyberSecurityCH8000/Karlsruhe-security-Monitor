import sys, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from report_snapshot import build_snapshot

class SnapshotTests(unittest.TestCase):
    def test_partial_failures_do_not_rejuvenate_old_reports(self):
        old = {'updated_at': '2026-12-03T08:00:00Z', 'sources': {'polizei': 'ok'}, 'items': [
            {'category': 'polizei', 'title': 'original', 'published': '2026-12-02T10:00:00Z'}]}
        fresh = [{'category': 'verkehr', 'title': 'new'}]
        first = build_snapshot(fresh, {'polizei': 'error', 'verkehr': 'ok'}, old, '2026-12-03T09:00:00Z')
        second = build_snapshot(fresh, {'polizei': 'error', 'verkehr': 'ok'}, first, '2026-12-03T10:00:00Z')
        police = next(x for x in second['items'] if x['category'] == 'polizei')
        self.assertEqual(police['retrievedAt'], old['updated_at'])
        self.assertEqual(police['published'], old['items'][0]['published'])
        self.assertEqual(second['sourceChecks']['polizei']['lastSuccessfulAt'], old['updated_at'])
        self.assertEqual(second['sourceChecks']['polizei']['checkedAt'], '2026-12-03T10:00:00Z')
        self.assertTrue(police['stale'])
        self.assertNotIn('retrievedAt', old['items'][0])

    def test_unknown_legacy_age_is_not_inferred_from_failed_run(self):
        old = {'updated_at': '2026-12-03T09:00:00Z', 'sources': {'polizei': 'stale'},
               'items': [{'category': 'polizei', 'title': 'older'}]}
        result = build_snapshot([], {'polizei': 'error', 'verkehr': 'error'}, old, '2026-12-03T10:00:00Z')
        self.assertIsNone(result['items'][0]['retrievedAt'])
        self.assertIsNone(result['sourceChecks']['polizei']['lastSuccessfulAt'])

    def test_recovery_and_valid_empty_source_replace_stale_content(self):
        old = {'updated_at': 'old', 'sources': {'polizei': 'stale'},
               'items': [{'category': 'polizei', 'title': 'old', 'stale': True, 'retrievedAt': 'original'}]}
        recovered = build_snapshot([{'category': 'polizei', 'title': 'recovered'}], {'polizei': 'ok'}, old, 'new')
        self.assertEqual(recovered['items'][0]['retrievedAt'], 'new')
        self.assertFalse(recovered['items'][0]['stale'])
        empty = build_snapshot([], {'polizei': 'ok', 'verkehr': 'ok'}, recovered, 'newer')
        self.assertEqual(empty['items'], [])
        with self.assertRaises(ValueError):
            build_snapshot([], {'polizei': 'error', 'verkehr': 'error'}, {}, 'failed')
