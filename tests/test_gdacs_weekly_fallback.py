import datetime as dt,json,pathlib,sys,tempfile,unittest,urllib.error
from email.utils import format_datetime
from unittest.mock import patch
sys.path.insert(0,str(pathlib.Path(__file__).parents[1]/'scripts'))
import refresh_public_data as feeds
import gdacs_rss as rss

def xml(when=None,point='49 8',count=1):
 when=when or format_datetime(dt.datetime.now(dt.timezone.utc))
 lat,lon=point.split()
 item='<item><title>Official flood</title><link>https://www.gdacs.org/report.aspx?eventid=12</link><g:eventtype>FL</g:eventtype><g:eventid>12</g:eventid><g:fromdate>'+when+'</g:fromdate><geo:Point><geo:lat>'+lat+'</geo:lat><geo:long>'+lon+'</geo:long></geo:Point></item>'
 return ('<rss xmlns:g="http://www.gdacs.org" xmlns:geo="http://www.w3.org/2003/01/geo/wgs84_pos#"><channel><pubDate>'+when+'</pubDate>'+item*count+'</channel></rss>').encode()

class WeeklyFallback(unittest.TestCase):
 def test_primary_success_does_not_fetch_weekly(self):
  with tempfile.TemporaryDirectory() as folder,patch.object(feeds,'ROOT',pathlib.Path(folder)),patch.object(feeds,'fetch',return_value=xml()) as fetch:
   _,status=feeds.refresh_one('gdacs')
   self.assertTrue(status['ok']);self.assertEqual(status['source'],feeds.URLS['gdacs'][1]);self.assertEqual(fetch.call_count,1)

 def test_timeout_switches_once_with_original_clock_point_and_scope(self):
  raw=xml();original=rss.parse(raw)
  for error in (TimeoutError('offline'),urllib.error.URLError(TimeoutError('offline'))):
   with self.subTest(error=type(error).__name__),tempfile.TemporaryDirectory() as folder,patch.object(feeds,'ROOT',pathlib.Path(folder)),patch.object(feeds,'fetch',side_effect=[error,raw]) as fetch:
    _,status=feeds.refresh_one('gdacs');data=json.loads((pathlib.Path(folder)/'global-disasters.json').read_text())
    self.assertTrue(status['ok']);self.assertEqual(status['source'],rss.TIMEOUT_FALLBACK)
    self.assertEqual([x.args[0] for x in fetch.call_args_list],[feeds.URLS['gdacs'][1],rss.TIMEOUT_FALLBACK])
    self.assertEqual(data['sourceTime'],original['sourceTime']);self.assertEqual(data['events'],original['events']);self.assertIn('Sieben-Tage',data['scope']);self.assertIn('fallbackReason',data)

 def test_access_denials_dns_and_bad_primary_content_never_switch(self):
  errors=[urllib.error.HTTPError(feeds.URLS['gdacs'][1],code,'denied',{},None) for code in (400,403,429,503)]
  errors.append(urllib.error.URLError('DNS failure'))
  for error in errors:
   with self.subTest(error=str(error)),tempfile.TemporaryDirectory() as folder,patch.object(feeds,'ROOT',pathlib.Path(folder)),patch.object(feeds,'fetch',side_effect=error) as fetch:
    _,status=feeds.refresh_one('gdacs');self.assertFalse(status['ok']);self.assertEqual(fetch.call_count,1)
  with tempfile.TemporaryDirectory() as folder,patch.object(feeds,'ROOT',pathlib.Path(folder)),patch.object(feeds,'fetch',return_value=b'<html>verification required</html>') as fetch:
   self.assertFalse(feeds.refresh_one('gdacs')[1]['ok']);self.assertEqual(fetch.call_count,1)

 def test_failed_weekly_preserves_archive_bytes_and_success_clock(self):
  for replacement in (TimeoutError('weekly offline'),xml('Mon, 01 Jan 2001 00:00:00 GMT'),b'<rss>broken'):
   with self.subTest(replacement=type(replacement).__name__),tempfile.TemporaryDirectory() as folder,patch.object(feeds,'ROOT',pathlib.Path(folder)):
    target=pathlib.Path(folder)/'global-disasters.json';before=b'{"updated_at":"2026-12-29T18:00:00+00:00","events":[]}'
    target.write_bytes(before)
    with patch.object(feeds,'fetch',side_effect=[TimeoutError('primary'),replacement]):status=feeds.refresh_one('gdacs')[1]
    self.assertFalse(status['ok']);self.assertTrue(status['retained']);self.assertEqual(status['lastSuccessfulAt'],'2026-12-29T18:00:00+00:00');self.assertEqual(target.read_bytes(),before)

 def test_no_truncation_or_partial_invalid_points(self):
  for raw in (xml(count=501),xml(point='999 8'),xml().replace(b'<g:eventid>12</g:eventid>',b''),b'<!DOCTYPE rss>'+xml(),b'x'*16_000_001):
   with self.subTest(size=len(raw)),self.assertRaises((ValueError,TypeError)):rss.timeout_fallback(raw)

 def test_older_weekly_source_cannot_replace_newer_archive(self):
  raw=xml();newer=(dt.datetime.fromisoformat(rss.parse(raw)['sourceTime'])+dt.timedelta(seconds=1)).isoformat()
  with self.assertRaises(ValueError):rss.timeout_fallback(raw,{'sourceTime':newer})

if __name__=='__main__':unittest.main()
