import copy
import datetime as dt
import importlib.util
import json
import pathlib
import sys
import tempfile
import unittest
import urllib.error
from unittest.mock import patch

SCRIPTS = pathlib.Path(__file__).parents[1] / 'scripts'
sys.path.insert(0, str(SCRIPTS))
import cisa_mirror as mirror
spec = importlib.util.spec_from_file_location('cisa_feeds', SCRIPTS / 'refresh_public_data.py')
feeds = importlib.util.module_from_spec(spec)
spec.loader.exec_module(feeds)

def catalog():
    return dict(catalogVersion='2026.12.28', dateReleased='2026-12-28T18:50:03Z', count=1,
                vulnerabilities=[dict(cveID='CVE-2026-12345', vendorProject='Vendor', product='Product',
                                      vulnerabilityName='Example', dateAdded='2026-12-28', shortDescription='Example description',
                                      requiredAction='Update', dueDate='2027-01-18', notes='', cwes=['CWE-20'])])

class MirrorTests(unittest.TestCase):
    def test_complete_original_rows_and_clock_preserved(self):
        d = catalog()
        out = mirror.collect(lambda u: json.dumps(d).encode())
        self.assertEqual(out['vulnerabilities'], d['vulnerabilities'])
        self.assertEqual(out['sourceTime'], d['dateReleased'])
        self.assertEqual(out['canonicalSource'], feeds.URLS['cyber'][1])
        self.assertNotIn('retrievedAt', out)

    def test_bad_payloads_rejected(self):
        changes = [lambda d: d.update(count=2), lambda d: d.update(count=True),
                   lambda d: d.update(vulnerabilities=[]), lambda d: d.update(catalogVersion=''),
                   lambda d: d.update(dateReleased='2026-12-28T18:50:03'),
                   lambda d: d.update(dateReleased=(dt.datetime.now(dt.timezone.utc)+dt.timedelta(days=1)).isoformat()),
                   lambda d: d['vulnerabilities'][0].update(cveID='CVE-bad'),
                   lambda d: d['vulnerabilities'][0].pop('requiredAction'),
                   lambda d: (d['vulnerabilities'].append(copy.deepcopy(d['vulnerabilities'][0])),d.update(count=2))]
        for change in changes:
            with self.subTest(change=changes.index(change)):
                d = catalog(); change(d)
                with self.assertRaises((ValueError,TypeError)):
                    mirror.collect(lambda u: json.dumps(d).encode())
        for raw in [b'{}', b'[]', b'<html>Access denied</html>']:
            with self.subTest(raw=raw), self.assertRaises(ValueError):
                mirror.collect(lambda u: raw)

    def test_regression_and_same_clock_conflict_rejected(self):
        d = catalog()
        previous = dict(sourceTime='2026-12-29T00:00:00Z', vulnerabilities=d['vulnerabilities'])
        with self.assertRaisesRegex(ValueError,'older'):
            mirror.collect(lambda u: json.dumps(d).encode(), previous)
        previous['sourceTime'] = d['dateReleased']
        previous['vulnerabilities'] = copy.deepcopy(d['vulnerabilities'])
        previous['vulnerabilities'][0]['requiredAction'] = 'Different'
        with self.assertRaisesRegex(ValueError,'unchanged release'):
            mirror.collect(lambda u: json.dumps(d).encode(), previous)

    def test_http_403_uses_official_mirror_and_reports_actual_source(self):
        d = catalog(); seen = []
        def fetch(url):
            seen.append(url)
            if url == feeds.URLS['cyber'][1]:
                raise urllib.error.HTTPError(url,403,'Forbidden',{},None)
            self.assertEqual(url,mirror.MIRROR)
            return json.dumps(d).encode()
        with tempfile.TemporaryDirectory() as root,patch.object(feeds,'ROOT',pathlib.Path(root)),patch.object(feeds,'fetch',side_effect=fetch):
            _, status = feeds.refresh_one('cyber')
            self.assertTrue(status['ok'])
            out = json.loads((pathlib.Path(root)/'cyber-warnings.json').read_text())
            self.assertEqual(status['source'],mirror.MIRROR)
            self.assertEqual(out['sourceTime'],d['dateReleased'])
            self.assertEqual(out['updated_at'],out['retrievedAt'])
            self.assertEqual(out['vulnerabilities'],d['vulnerabilities'])
            self.assertIn('403',out['fallbackReason'])
            self.assertEqual(seen,[feeds.URLS['cyber'][1],mirror.MIRROR])

    def test_double_failure_preserves_existing_bytes_and_success_clock(self):
        for raw in [b'{}',json.dumps(dict(catalog(),dateReleased='2026-12-27T18:50:03Z')).encode()]:
            with self.subTest(raw=raw):
                def fetch(url):
                    if url == feeds.URLS['cyber'][1]:
                        raise urllib.error.HTTPError(url,403,'Forbidden',{},None)
                    return raw
                with tempfile.TemporaryDirectory() as root,patch.object(feeds,'ROOT',pathlib.Path(root)),patch.object(feeds,'fetch',side_effect=fetch):
                    path = pathlib.Path(root)/'cyber-warnings.json'
                    previous = dict(vulnerabilities=catalog()['vulnerabilities'],sourceTime=catalog()['dateReleased'],updated_at='2026-12-28T20:00:00Z')
                    path.write_text(json.dumps(previous)); original = path.read_bytes()
                    _, status = feeds.refresh_one('cyber')
                    self.assertFalse(status['ok'])
                    self.assertEqual(path.read_bytes(),original)
                    self.assertEqual(status['lastSuccessfulAt'],previous['updated_at'])

    def test_successful_primary_does_not_fetch_mirror(self):
        seen = []
        def fetch(url):
            seen.append(url)
            return json.dumps(catalog()).encode()
        with tempfile.TemporaryDirectory() as root,patch.object(feeds,'ROOT',pathlib.Path(root)),patch.object(feeds,'fetch',side_effect=fetch):
            _,status = feeds.refresh_one('cyber')
            self.assertTrue(status['ok'])
            self.assertEqual(seen,[feeds.URLS['cyber'][1]])
            self.assertEqual(status['source'],feeds.URLS['cyber'][1])

if __name__ == '__main__':
    unittest.main()
