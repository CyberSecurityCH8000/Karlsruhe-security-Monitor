import importlib.util, json, pathlib, tempfile, unittest
from unittest.mock import patch
spec=importlib.util.spec_from_file_location('feeds',pathlib.Path(__file__).parents[1]/'scripts/refresh_public_data.py');feeds=importlib.util.module_from_spec(spec);spec.loader.exec_module(feeds)
class Feeds(unittest.TestCase):
 def test_invalid_sources_do_not_replace_last_good(self):
  with tempfile.TemporaryDirectory() as root,patch.object(feeds,'ROOT',pathlib.Path(root)),patch.object(feeds,'fetch',return_value=b'{"unexpected":true}'):
   for kind,(name,url) in feeds.URLS.items():
    p=pathlib.Path(root)/name;p.write_text('{"updated_at":"2026-12-01T12:00:00Z","retained":true}')
    old=p.read_bytes();_,status=feeds.refresh_one(kind)
    self.assertFalse(status['ok']);self.assertEqual(p.read_bytes(),old);self.assertEqual(status['lastSuccessfulAt'],'2026-12-01T12:00:00Z')
 def test_empty_nina_is_valid_not_an_error(self):
  self.assertEqual(feeds.parse('nina',b'[]')['warnings'],[])
 def test_dwd_wrapper_and_exact_district(self):
  d=feeds.parse('dwd',b'warnWetter.loadWarnings({"warnings":{"001a":[{"headline":"Glatt","start":123,"end":456}]}});')
  self.assertEqual(d['warnings'][0]['district'],'001a');self.assertEqual(d['warnings'][0]['end'],456)
 def test_gdacs_coordinates_and_url(self):
  f=lambda c,u:{'geometry':{'type':'Point','coordinates':c},'properties':{'url':u,'eventid':7}}
  d=feeds.parse('gdacs',json.dumps({'features':[f([8,49],{'report':'https://www.gdacs.org/report.aspx?eventid=7'}),f([999,49],''),f([float('nan'),49],'')]}).encode())
  self.assertEqual(len(d['events']),1);self.assertEqual(d['events'][0]['lat'],49);self.assertTrue(d['events'][0]['url'].endswith('eventid=7'))
 def test_travel_rejects_non_official_and_preserves_publication(self):
  xml=b'<rss><channel><item><title>A</title><link>https://www.auswaertiges-amt.de/de/a</link><pubDate>original</pubDate></item><item><title>B</title><link>javascript:alert(1)</link></item></channel></rss>'
  d=feeds.parse('travel',xml);self.assertEqual(len(d['updates']),1);self.assertEqual(d['updates'][0]['published'],'original')
 def test_successful_refresh_atomic_and_source_time_separate(self):
  with tempfile.TemporaryDirectory() as root,patch.object(feeds,'ROOT',pathlib.Path(root)),patch.object(feeds,'fetch',return_value=b'[]'):
   _,s=feeds.refresh_one('nina');d=json.loads((pathlib.Path(root)/'warnings.json').read_text());self.assertTrue(s['ok']);self.assertIsNone(d['sourceTime']);self.assertEqual(d['updated_at'],d['retrievedAt'])
 def test_berlin_official_json_full_response(self):
  row=dict(datum='17.08.2034',von='10:00',bis='12:00',thema='A & B <Test>',plz='10117',strasse_nr='Platz',aufzugsstrecke='')
  payload=dict(messages=dict(success=True),results=dict(count=1),index=[row])
  result=feeds.parse('demonstrations',json.dumps(payload).encode())
  self.assertEqual(len(result['events']),1)
  self.assertEqual(result['events'][0]['title'],'A & B <Test>')
  self.assertIsNone(result['sourceTime'])
  self.assertIn('all.json',feeds.URLS['demonstrations'][1])
  payload['results']['count']=2
  with self.assertRaisesRegex(ValueError,'Incomplete'):
   feeds.parse('demonstrations',json.dumps(payload).encode())
  payload['results']['count']=1
  payload['messages']['success']=False
  with self.assertRaises(ValueError):
   feeds.parse('demonstrations',json.dumps(payload).encode())
if __name__=='__main__':unittest.main()
