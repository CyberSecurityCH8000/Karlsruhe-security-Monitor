import copy
import datetime as dt
import pathlib
import sys
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / 'scripts'))
import revalidate_rnv_notices as rnv

NOW = dt.datetime(2026, 12, 27, 2, 0, tzinfo=dt.timezone.utc)
URL = rnv.INDEX + 'verified-notice/'
DOC = '<main><h1>Original notice</h1><p>' + 'Official timetable and bus replacement details. ' * 10 + '</p></main>'
INDEX = '<main><a href="verified-notice/">Existing</a><a href="new-notice/">New</a><a href="https://evil.example/">Bad</a></main>'


def fixture():
    return {'schemaVersion': 1, 'checkedAt': '2026-12-26T01:00:00+00:00', 'partial': True,
            'items': [{'id': 'curated', 'title': 'Human checked summary', 'details': ['Verified facts'],
                       'sourceUrl': URL, 'validThrough': '2027-01-01',
                       'checkedAt': '2026-12-26T01:00:00+00:00', 'sourceStatus': 'ok',
                       'originalFingerprintVersion': 2,
                       'originalMainSha256': rnv.fingerprint(DOC)}]}


class Revalidation(unittest.TestCase):
    def test_unchanged_original_new_actual_check_no_summary_change(self):
        old = fixture()
        saved = copy.deepcopy(old)
        result, errors, changed = rnv.revalidate(old, lambda u: INDEX if u == rnv.INDEX else DOC, NOW)
        self.assertTrue(changed)
        self.assertEqual(errors, [])
        self.assertEqual(result['items'][0]['checkedAt'], NOW.isoformat())
        self.assertEqual(result['items'][0]['details'], old['items'][0]['details'])
        self.assertEqual(result['items'][0]['title'], old['items'][0]['title'])
        self.assertTrue(result['partial'])
        self.assertEqual(old, saved)

    def test_changed_original_retains_last_verified_summary_and_clock(self):
        old = fixture()
        result, errors, _ = rnv.revalidate(old, lambda u: INDEX if u == rnv.INDEX else DOC.replace('timetable', 'cancellation'), NOW)
        self.assertEqual(errors, ['curated'])
        self.assertEqual(result['items'][0]['checkedAt'], old['items'][0]['checkedAt'])
        self.assertEqual(result['items'][0]['details'], old['items'][0]['details'])
        self.assertEqual(result['items'][0]['sourceStatus'], 'error')

    def test_network_failure_preserves_clock_and_content(self):
        def fetch(url):
            if url == rnv.INDEX:
                return INDEX
            raise OSError('HTTP 503')
        old = fixture()
        result, errors, _ = rnv.revalidate(old, fetch, NOW)
        self.assertEqual(errors, ['curated'])
        self.assertEqual(result['items'][0]['checkedAt'], old['items'][0]['checkedAt'])
        self.assertIn('503', result['items'][0]['sourceError'])

    def test_expired_removed_original_not_retried_or_rejuvenated(self):
        old = fixture()
        old['items'][0].update(validThrough='2026-12-25', sourceStatus='error', sourceError='HTTP 404')
        calls = []
        result, errors, _ = rnv.revalidate(old, lambda u: calls.append(u) or INDEX, NOW)
        self.assertEqual(calls, [rnv.INDEX])
        self.assertEqual(result['items'], old['items'])
        self.assertEqual(errors, [])

    def test_minimum_interval_without_network_or_mutation(self):
        old = fixture()
        old['lastAttemptAt'] = (NOW-dt.timedelta(seconds=2699)).isoformat()
        result, errors, changed = rnv.revalidate(old, lambda u: self.fail('unexpected network'), NOW)
        self.assertFalse(changed)
        self.assertEqual(result, old)
        self.assertEqual(errors, [])

    def test_quarter_hour_runs_with_jitter_check_before_one_hour(self):
        old = fixture()
        old['lastAttemptAt'] = NOW.isoformat()
        old['checkedAt'] = NOW.isoformat()
        old['items'][0]['checkedAt'] = NOW.isoformat()
        calls = []
        def network(url):
            calls.append(url)
            return INDEX if url == rnv.INDEX else DOC
        # A run just before the 45-minute boundary waits. The next run still
        # checks before an hour, rather than skipping the hour boundary too.
        for seconds in (899, 1799, 2699):
            result, errors, changed = rnv.revalidate(old, network, NOW+dt.timedelta(seconds=seconds))
            self.assertFalse(changed)
            self.assertEqual(result, old)
            self.assertEqual(errors, [])
        self.assertEqual(calls, [])
        check = NOW+dt.timedelta(seconds=3599)
        result, errors, changed = rnv.revalidate(old, network, check)
        self.assertTrue(changed)
        self.assertEqual(errors, [])
        self.assertEqual(calls, [URL, rnv.INDEX])
        self.assertEqual(result['items'][0]['checkedAt'], check.isoformat())
        self.assertEqual(result['lastAttemptAt'], check.isoformat())

    def test_exact_interval_permits_check_but_failure_keeps_verified_clock(self):
        old = fixture()
        old['lastAttemptAt'] = NOW.isoformat()
        checked = old['items'][0]['checkedAt']
        def network(url):
            if url == rnv.INDEX:
                return INDEX
            raise OSError('HTTP 503')
        result, errors, changed = rnv.revalidate(old, network, NOW+dt.timedelta(seconds=2700))
        self.assertTrue(changed)
        self.assertEqual(errors, ['curated'])
        self.assertEqual(result['items'][0]['checkedAt'], checked)
        self.assertEqual(result['items'][0]['details'], old['items'][0]['details'])
        self.assertEqual(result['items'][0]['sourceStatus'], 'error')

    def test_unknown_links_remain_unreviewed_not_new_verified_items(self):
        result, _, _ = rnv.revalidate(fixture(), lambda u: INDEX if u == rnv.INDEX else DOC, NOW)
        self.assertEqual(result['unreviewedSourceUrls'], [rnv.INDEX+'new-notice/'])
        self.assertEqual(len(result['items']), 1)

    def test_no_unverified_baseline_is_silently_accepted(self):
        old = fixture()
        del old['items'][0]['originalMainSha256']
        result, errors, _ = rnv.revalidate(old, lambda u: INDEX if u == rnv.INDEX else DOC, NOW)
        self.assertEqual(errors, ['curated'])
        self.assertEqual(result['items'][0]['checkedAt'], old['items'][0]['checkedAt'])

    def test_missing_main_and_unapproved_url_fail(self):
        with self.assertRaises(ValueError):
            rnv.fingerprint('<html>'+('Challenge ' * 100)+'</html>')
        old = fixture()
        old['items'][0]['sourceUrl'] = 'https://evil.example/feed'
        with self.assertRaises(ValueError):
            rnv.revalidate(old, lambda u: self.fail('unexpected network'), NOW)

    def test_outside_main_and_script_changes_do_not_rewrite_summary(self):
        self.assertEqual(rnv.fingerprint(DOC), rnv.fingerprint('<header>Different navigation</header>'+DOC+'<footer>New footer</footer>'))
        self.assertEqual(rnv.fingerprint(DOC), rnv.fingerprint(DOC.replace('</main>', '<script>dynamic123</script></main>')))

    def test_custom_line_attribute_is_semantic_even_without_text_change(self):
        first = DOC.replace('</main>', '<rnv-line text="87" color="red"></rnv-line></main>')
        changed = first.replace('text="87"', 'text="97"')
        self.assertNotEqual(rnv.fingerprint(first), rnv.fingerprint(changed))
        self.assertEqual(rnv.fingerprint(first), rnv.fingerprint(first.replace('red', 'blue')))
        old = fixture()
        old['items'][0]['originalMainSha256'] = rnv.fingerprint(first)
        result, errors, _ = rnv.revalidate(old, lambda u: INDEX if u == rnv.INDEX else changed, NOW)
        self.assertEqual(errors, ['curated'])
        self.assertEqual(result['items'][0]['checkedAt'], old['items'][0]['checkedAt'])

    def test_old_fingerprint_version_requires_editorial_review(self):
        old = fixture()
        del old['items'][0]['originalFingerprintVersion']
        _, errors, _ = rnv.revalidate(old, lambda u: INDEX, NOW)
        self.assertEqual(errors, ['curated'])

    def test_open_end_has_no_fabricated_date_and_is_rechecked(self):
        old = fixture()
        old['items'][0].update(validThrough=None, validFrom='2026-08-01', validityKind='open-ended')
        result, errors, _ = rnv.revalidate(old, lambda u: INDEX if u == rnv.INDEX else DOC, NOW)
        self.assertEqual(errors, [])
        self.assertIsNone(result['items'][0]['validThrough'])
        self.assertEqual(result['items'][0]['checkedAt'], NOW.isoformat())
        old['items'][0].pop('validityKind')
        with self.assertRaises(ValueError):
            rnv.revalidate(old, lambda u: DOC, NOW)

    def test_two_index_pages_and_cycle_are_bounded_and_deduplicated(self):
        page2 = rnv.INDEX+'seite/2/'
        docs = {rnv.INDEX: INDEX+'<a href="seite/2/">Next</a>', page2: '<a href="other/">Other</a><a href="seite/2/">Self</a>'}
        calls = []
        result, errors, _ = rnv.revalidate(fixture(), lambda u: calls.append(u) or docs.get(u, DOC), NOW)
        self.assertEqual(errors, [])
        self.assertEqual(result['indexPageUrls'], [rnv.INDEX, page2])
        self.assertEqual(result['indexNoticeCount'], 3)
        self.assertEqual(calls.count(page2), 1)

    def test_failed_or_excessive_pagination_preserves_previous_discovery(self):
        old = fixture()
        old['unreviewedSourceUrls'] = ['previously-discovered']
        def network(url):
            if '/seite/' in url:
                raise OSError('HTTP 503')
            return INDEX+'<a href="seite/2/">Next</a>' if url == rnv.INDEX else DOC
        result, errors, _ = rnv.revalidate(old, network, NOW)
        self.assertEqual(errors, ['index'])
        self.assertEqual(result['unreviewedSourceUrls'], old['unreviewedSourceUrls'])
        calls = []
        def excessive(url):
            calls.append(url)
            return DOC if url == URL else '<a href="new-notice/">Item</a>'+''.join('<a href="seite/%d/">Next</a>' % n for n in range(2, 8))
        result, errors, _ = rnv.revalidate(old, excessive, NOW)
        self.assertEqual(errors, ['index'])
        self.assertEqual(len([u for u in calls if u != URL]), 5)
        self.assertEqual(result['unreviewedSourceUrls'], old['unreviewedSourceUrls'])


if __name__ == '__main__':
    unittest.main()

