import datetime as dt
import json
import pathlib
import sys
import unittest
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / 'scripts'))
from police_publication import publication_time, enrich_newest

URL='https://www.presseportal.de/blaulicht/pm/110972/6408311'
NOW=dt.datetime(2026,12,11,11,tzinfo=dt.timezone.utc)
def article(stamp='2026-12-11T10:04:42', url=URL):
    return {'@type':'NewsArticle','mainEntityOfPage':{'@id':url},'datePublished':stamp}
def raw(data):
    return ('<script type="application/ld+json">'+json.dumps(data)+'</script>').encode()
class PoliceTimeTests(unittest.TestCase):
    def test_verified_date_survives_without_new_request_and_keeps_provenance(self):
        old={'category':'polizei','url':URL,'title':'Same title','published':'2026-12-11T09:04:42+00:00','retrievedAt':'2026-12-11T10:00:00Z'}
        entries=[dict(old,published=None)]
        result=enrich_newest(entries,lambda _:self.fail('Known publication must not be fetched again'),NOW,previous=[old])
        self.assertEqual(result[0]['published'],old['published']);self.assertEqual(result[0]['publicationTimeFromSnapshotAt'],old['retrievedAt'])
        again=enrich_newest([dict(old,published=None)],lambda _:self.fail('Retained date must remain usable'),NOW,previous=[dict(result[0],retrievedAt='2026-12-11T10:50:00Z')])
        self.assertEqual(again[0]['publicationTimeFromSnapshotAt'],old['retrievedAt'])
    def test_reused_dates_do_not_consume_three_new_detail_requests(self):
        old={'category':'polizei','url':URL,'title':'known','published':'2026-12-11T09:04:42+00:00'}
        entries=[dict(old,published=None)]+[{'category':'polizei','url':URL,'title':str(i),'published':None} for i in range(5)]
        calls=[]
        def fetch(url):calls.append(url);return raw(article())
        result=enrich_newest(entries,fetch,NOW,previous=[old]);self.assertEqual(len(calls),3);self.assertEqual(sum(bool(x['published']) for x in result),4)
    def test_title_category_bad_time_or_conflicting_cache_is_not_reused(self):
        old={'category':'polizei','url':URL,'title':'same','published':'2026-12-11T09:04:42+00:00'}
        for previous in [[dict(old,title='changed')],[dict(old,category='verkehr')],[dict(old,published='bad')],[dict(old,published='2026-12-12T10:00:00Z')],[dict(old,published='2026-12-11T10:00:00')],[old,dict(old,published='2026-12-11T09:05:00Z'),old],[None,{'category':'polizei','published':5}]]:
            calls=[]
            def fetch(url):calls.append(url);raise TimeoutError()
            result=enrich_newest([dict(old,published=None)],fetch,NOW,previous=previous)
            self.assertEqual(len(calls),1);self.assertIsNone(result[0]['published'])
    def test_later_cached_rows_survive_even_after_budget_exhausted(self):
        old={'category':'polizei','url':URL,'title':'last','published':'2026-12-11T09:04:42+00:00'}
        entries=[{'url':URL,'title':str(i),'published':None} for i in range(3)]+[dict(old,published=None)]
        result=enrich_newest(entries,lambda _:raw(article()),NOW,previous=[old]);self.assertEqual(result[-1]['published'],old['published'])
    def test_exact_article_date_in_berlin_winter_and_summer(self):
        self.assertEqual(publication_time(raw(article()),URL,NOW),'2026-12-11T09:04:42+00:00')
        self.assertEqual(publication_time(raw(article('2026-07-11T10:04:42')),URL,NOW),'2026-07-11T08:04:42+00:00')
    def test_aware_time_and_nested_graph_preserved(self):
        self.assertEqual(publication_time(raw({'@graph':[{'@type':'Organization'},article('2026-12-11T10:04:42+01:00')]}),URL,NOW),'2026-12-11T09:04:42+00:00')
    def test_related_article_modified_time_and_missing_date_rejected(self):
        for data in [article(url=URL+'2'),{'@type':'NewsArticle','mainEntityOfPage':URL,'dateModified':'2026-12-11T10:00:00'}, {'@type':'Organization','url':URL,'datePublished':'2026-12-11T10:00:00'}]:
            with self.subTest(data=data),self.assertRaises(ValueError):publication_time(raw(data),URL,NOW)
    def test_invalid_future_ambiguous_and_conflicting_rejected(self):
        for data in [article('bad'),article('2026-12-12T10:00:00'),article('2026-10-25T02:30:00'),article('2026-03-29T02:30:00'),[article(),article('2026-12-11T10:05:00')]]:
            with self.subTest(data=data),self.assertRaises(ValueError):publication_time(raw(data),URL,NOW)
    def test_bounded_fetch_failure_keeps_unknown_and_known_dates(self):
        entries=[{'url':URL,'published':'known'}]+[{'url':URL,'published':None} for _ in range(5)]
        calls=[]
        def fetch(url):calls.append(url);raise TimeoutError()
        result=enrich_newest(entries,fetch,NOW)
        self.assertEqual(len(calls),3);self.assertEqual(result[0]['published'],'known');self.assertTrue(all(x['published'] is None for x in result[1:]))
    def test_not_a_different_host_or_newsroom(self):
        for url in [URL.replace('https:','http:'),URL.replace('/110972/','/999/'),URL+'?x=1',URL.replace('www.presseportal.de','www.presseportal.de.evil.test')]:
            with self.subTest(url=url),self.assertRaises(ValueError):publication_time(raw(article()),url,NOW)
if __name__=='__main__':unittest.main()
