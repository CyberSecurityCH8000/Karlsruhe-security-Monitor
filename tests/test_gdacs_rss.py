import datetime as dt,importlib.util,pathlib,sys,unittest
from email.utils import format_datetime
sys.path.insert(0,str(pathlib.Path(__file__).parents[1]/'scripts'))
import refresh_public_data as f
class GdacsRSS(unittest.TestCase):
 def xml(self,when=None,point='49 8'):
  when=when or format_datetime(dt.datetime.now(dt.timezone.utc))
  lat,lon=point.split()
  return ('\ufeff<rss xmlns:g="http://www.gdacs.org" xmlns:geo="http://www.w3.org/2003/01/geo/wgs84_pos#"><channel><pubDate>'+when+'</pubDate><copyright>public domain</copyright><item><title>Published event</title><link>http://www.gdacs.org/report.aspx?eventid=12</link><g:eventtype>FL</g:eventtype><g:eventid>12</g:eventid><g:fromdate>Mon, 07 Dec 2026 01:00:00 GMT</g:fromdate><g:todate>Wed, 09 Dec 2026 01:00:00 GMT</g:todate><geo:Point><geo:lat>'+lat+'</geo:lat><geo:long>'+lon+'</geo:long></geo:Point></item></channel></rss>').encode()
 def test_bom_time_geometry_and_future_window_preserved(self):
  d=f.parse('gdacs',self.xml());e=d['events'][0];self.assertEqual((e['lat'],e['lon']),(49,8));self.assertEqual(e['startsAt'],'2026-12-07T01:00:00+00:00');self.assertEqual(e['endsAt'],'2026-12-09T01:00:00+00:00');self.assertIsNone(e['sourceTime']);self.assertTrue(e['url'].startswith('https://www.gdacs.org/'));self.assertEqual(d['license'],'public domain')
 def test_stale_and_invalid_geometry_fail(self):
  with self.assertRaises(ValueError):f.parse('gdacs',self.xml('Mon, 01 Jan 2001 00:00:00 GMT'))
  with self.assertRaises(ValueError):f.parse('gdacs',self.xml(point='999 8'))
if __name__=='__main__':unittest.main()
