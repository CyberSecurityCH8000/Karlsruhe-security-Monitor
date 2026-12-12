import io,json,pathlib,sys,tempfile,unittest,urllib.error
from contextlib import redirect_stdout
from unittest.mock import patch,MagicMock
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'scripts'))
import refresh_public_data as feeds
from additional_sources import CERT_FEEDS
class CertRetryTests(unittest.TestCase):
 def response(self):
  r=MagicMock();r.__enter__.return_value.read.return_value=b'official';return r
 def test_all_three_official_feeds_recover_once_with_same_url(self):
  for _,url,_ in CERT_FEEDS:
   for e in [TimeoutError(),ConnectionResetError(104,'reset'),urllib.error.URLError(ConnectionResetError(104,'reset'))]:
    with self.subTest(url=url,error=type(e).__name__),patch.object(feeds.urllib.request,'urlopen',side_effect=[e,self.response()]) as request,redirect_stdout(io.StringIO()):
     self.assertEqual(feeds.fetch(url),b'official');self.assertEqual(request.call_count,2)
     self.assertEqual([x.args[0].full_url for x in request.call_args_list],[url,url])
 def test_no_retry_for_http_or_dns_failures(self):
  url=CERT_FEEDS[2][1]
  for e in [urllib.error.HTTPError(url,c,'error',{},None) for c in [403,429,503]]+[urllib.error.URLError('DNS failure')]:
   with self.subTest(error=str(e)),patch.object(feeds.urllib.request,'urlopen',side_effect=e) as request:
    with self.assertRaises(urllib.error.URLError):feeds.fetch(url)
    self.assertEqual(request.call_count,1)
 def test_repeated_reset_stops_after_second_attempt(self):
  with patch.object(feeds.urllib.request,'urlopen',side_effect=ConnectionResetError(104,'reset')) as request,redirect_stdout(io.StringIO()):
   with self.assertRaises(ConnectionResetError):feeds.fetch(CERT_FEEDS[2][1])
   self.assertEqual(request.call_count,2)
 def test_other_sources_do_not_gain_reset_retry(self):
  with patch.object(feeds.urllib.request,'urlopen',side_effect=ConnectionResetError(104,'reset')) as request:
   with self.assertRaises(ConnectionResetError):feeds.fetch(feeds.URLS['nina'][1])
   self.assertEqual(request.call_count,1)
 def test_last_good_snapshot_and_timestamp_retained(self):
  with tempfile.TemporaryDirectory() as tmp,patch.object(feeds,'ROOT',pathlib.Path(tmp)):
   p=pathlib.Path(tmp)/'cert-bund.json';old=b'{"updated_at":"2026-12-12T05:15:04+00:00","items":[]}'
   p.write_bytes(old)
   with patch.object(feeds.urllib.request,'urlopen',side_effect=ConnectionResetError(104,'reset')),redirect_stdout(io.StringIO()):
    _,status=feeds.refresh_one('cert-bund')
   self.assertFalse(status['ok']);self.assertTrue(status['retained']);self.assertEqual(p.read_bytes(),old)
   self.assertEqual(status['lastSuccessfulAt'],'2026-12-12T05:15:04+00:00')
if __name__=='__main__':unittest.main()
