import datetime as dt,json,pathlib,sys,unittest
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'scripts'))
from additional_sources import cert,water,collect_cert,CERT_FEEDS
import tempfile
from unittest.mock import patch
import refresh_public_data as pipeline
from email.utils import format_datetime
class TestAdditionalSources(unittest.TestCase):
 def rss(self,name='Feed',count=1):
  stamp=format_datetime(dt.datetime.now(dt.timezone.utc)-dt.timedelta(minutes=1))
  return ('<rss><channel>'+''.join(f'<item><title>{name} {i}</title><link>https://wid.cert-bund.de/portal/wid/{name}/{i}</link><pubDate>{stamp}</pubDate></item>'for i in range(count))+'</channel></rss>').encode()
 def test_three_real_feed_clocks_and_quota_preserve_wid(self):
  calls=[]
  def fetch(url):calls.append(url);return self.rss(str(len(calls)),100)
  data=collect_cert(fetch);self.assertEqual(calls,[x[1]for x in CERT_FEEDS]);self.assertEqual(len(data['items']),160);self.assertEqual([x['items']for x in data['feeds']],[100,30,30]);self.assertEqual({x['feedId']for x in data['items']},{x[0]for x in CERT_FEEDS})
  for f in data['feeds']:self.assertLessEqual(dt.datetime.fromisoformat(f['sourceTime']),dt.datetime.fromisoformat(f['retrievedAt']))
 def test_cross_feed_deduplication(self):
  data=collect_cert(lambda _:self.rss());self.assertEqual(len(data['items']),1);self.assertEqual(len(data['feeds']),3)
 def test_any_feed_error_retains_entire_last_good(self):
  for index in range(3):
   with self.subTest(index=index),tempfile.TemporaryDirectory()as name:
    root=pathlib.Path(name);p=root/'cert-bund.json';p.write_text('{"updated_at":"2026-12-10T00:00:00Z","items":["last good"]}');before=p.read_bytes();responses=[self.rss('a'),self.rss('b'),self.rss('c')];responses[index]=OSError('source timeout')
    with patch.object(pipeline,'ROOT',root),patch.object(pipeline,'fetch',side_effect=responses):
     _,s=pipeline.refresh_one('cert-bund');self.assertFalse(s['ok']);self.assertTrue(s['retained']);self.assertIn(CERT_FEEDS[index][0],s['error']);self.assertEqual(p.read_bytes(),before)
 def test_one_malformed_or_empty_feed_rejected(self):
  for bad in [b'<html>Gateway error</html>',b'<rss><channel/></rss>']:
   with self.subTest(raw=bad),self.assertRaises(ValueError):collect_cert(lambda _:bad)
 def test_cert(self):
  stamp=format_datetime(dt.datetime.now(dt.timezone.utc)-dt.timedelta(minutes=1))
  item=f'<item><title>Advisory</title><link>https://wid.cert-bund.de/portal/wid/kurzinformationen</link><pubDate>{stamp}</pubDate></item>'
  self.assertEqual(len(cert(('<rss><channel>'+item+item+'</channel></rss>').encode())['items']),1)
  with self.assertRaises(ValueError):cert(('<rss><channel>'+item.replace('wid.cert-bund.de','example.org')+'</channel></rss>').encode())
 def test_water(self):
  now=dt.datetime.now(dt.timezone.utc)
  self.assertEqual(water(json.dumps({'timestamp':now.isoformat(),'value':425}).encode())['value'],425)
  for value in (True,-1,3000,float('nan')):
   with self.assertRaises(ValueError):water(json.dumps({'timestamp':now.isoformat(),'value':value}).encode())
  with self.assertRaises(ValueError):water(json.dumps({'timestamp':(now-dt.timedelta(hours=3)).isoformat(),'value':425}).encode())
 def test_description_is_source_text_without_active_markup(self):
  raw=self.rss().decode().replace('</item>','<description><![CDATA[<p>Update &amp; Schutz.</p><script>hidden()</script><style>hidden</style><p>Nur Quelle.</p>]]></description></item>')
  item=cert(raw.encode())['items'][0]
  self.assertEqual(item['summary'],'Update & Schutz. Nur Quelle.')
  self.assertNotIn('summary',cert(self.rss())['items'][0])
 def test_description_bound_and_nested_markup(self):
  for value,expected in [('<p>Amtlicher <b>Hinweis</b>.</p>','Amtlicher Hinweis.'),('x'*3000,'x'*2000)]:
   raw=self.rss().decode().replace('</item>',f'<description>{value}</description></item>')
   self.assertEqual(cert(raw.encode())['items'][0]['summary'],expected)

