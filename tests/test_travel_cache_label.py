import json
import unittest
from scripts import travel_opendata as aa


class DirectoryCache(unittest.TestCase):
    def setUp(self):
        self.rows = {str(100+i): dict(lastModified=1798107966, effective=1798107900,
            title='Country '+str(i), countryName='Country '+str(i),
            countryCode=chr(65+i//26)+chr(65+i%26), iso3CountryCode='X'+chr(65+i//26)+chr(65+i%26),
            warning=False, partialWarning=False, situationWarning=False, situationPartWarning=False)
            for i in range(150)}
        self.calls = []
        self.detail_name = 'Canonical country'

    def fetch(self, url):
        self.calls.append(url)
        if url == aa.SOURCE:
            return json.dumps({'response': dict(self.rows, lastModified=1787576330, contentList=list(self.rows))}).encode()
        key = url.rsplit('/', 1)[1]
        return json.dumps({'response': {key: dict(self.rows[key], countryName=self.detail_name,
            content='Original full text', lastChanges='Original changes', disclaimer='Original disclaimer'), 'contentList':[key]}}).encode()

    def previous(self):
        return {'type':'complete_official_country_details', 'updates': [dict(row, id=key,
            content='Cached full text', lastChanges='Original changes', disclaimer='Original disclaimer')
            for key, row in self.rows.items()]}

    def test_name_only_change_refetched_once_then_cached(self):
        previous = self.previous()
        self.rows['100']['countryName'] = 'Changed directory label'
        first = aa.collect(self.fetch, previous)
        self.assertEqual(self.calls, [aa.SOURCE, aa.SOURCE+'/100'])
        self.assertEqual(next(r for r in first['updates'] if r['id']=='100')['countryName'], self.detail_name)
        self.calls.clear()
        self.assertEqual(aa.collect(self.fetch, first), first)
        self.assertEqual(self.calls, [aa.SOURCE])
        self.rows['100']['countryName'] = 'Another directory label'
        self.calls.clear(); aa.collect(self.fetch, first)
        self.assertEqual(self.calls, [aa.SOURCE, aa.SOURCE+'/100'])

    def test_legacy_matching_cache_needs_no_detail_burst(self):
        aa.collect(self.fetch, self.previous())
        self.assertEqual(self.calls, [aa.SOURCE])

    def test_name_change_failed_detail_is_not_silently_accepted(self):
        previous = self.previous()
        self.rows['100']['countryName'] = 'Changed'
        def blocked(url):
            return self.fetch(url) if url == aa.SOURCE else b'<html>Access verification</html>'
        with self.assertRaises(ValueError): aa.collect(blocked, previous)
        self.assertNotIn('directoryMetadata', previous)


if __name__ == '__main__': unittest.main()
