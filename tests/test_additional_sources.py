import datetime as dt,json,pathlib,sys,unittest
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'scripts'))
from additional_sources import cert,water
from email.utils import format_datetime
class TestAdditionalSources(unittest.TestCase):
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
