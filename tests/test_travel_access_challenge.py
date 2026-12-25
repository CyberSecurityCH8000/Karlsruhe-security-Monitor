import io,pathlib,sys,tempfile,unittest,urllib.error
from unittest.mock import patch
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'scripts'))
import refresh_public_data as feeds

class TravelAccessTests(unittest.TestCase):
 def error(self,body,code=400):
  return urllib.error.HTTPError(feeds.URLS['travel'][1],code,'Bad request',{},io.BytesIO(body))
 def test_challenge_preserves_previous_data_and_last_success(self):
  with tempfile.TemporaryDirectory() as tmp:
   root=pathlib.Path(tmp);path=root/'travel-updates.json'
   old=b'{"updated_at":"2026-12-13T02:00:42Z","updates":[{"title":"Verified original"}]}'
   path.write_bytes(old)
   with patch.object(feeds,'ROOT',root),patch.object(feeds.urllib.request,'urlopen',side_effect=self.error(b'<title>Enodia Verification</title>')) as request:
    kind,status=feeds.refresh_one('travel')
   self.assertEqual(request.call_count,2) # RSS, then the documented independent OpenData endpoint
   self.assertEqual(kind,'travel');self.assertFalse(status['ok']);self.assertTrue(status['retained'])
   self.assertEqual(status['lastSuccessfulAt'],'2026-12-13T02:00:42Z')
   self.assertIn('documented OpenData fallback failed',status['error']);self.assertIn('HTTP 400',status['error'])
   self.assertEqual(path.read_bytes(),old)
 def test_other_http_errors_are_not_reclassified_or_retried(self):
  for code,body in [(400,b'ordinary bad request'),(403,b'Enodia Verification'),(429,b'rate limit')]:
   with self.subTest(code=code),patch.object(feeds.urllib.request,'urlopen',side_effect=self.error(body,code)) as request:
    with self.assertRaises(urllib.error.HTTPError):feeds.fetch(feeds.URLS['travel'][1])
    self.assertEqual(request.call_count,1)
 def test_error_prefix_is_bounded(self):
  body=io.BytesIO(b'x'*4096+b'Enodia Verification')
  err=urllib.error.HTTPError(feeds.URLS['travel'][1],400,'Bad request',{},body)
  with patch.object(feeds.urllib.request,'urlopen',side_effect=err):
   with self.assertRaises(urllib.error.HTTPError):feeds.fetch(feeds.URLS['travel'][1])
  self.assertEqual(body.tell(),4096)
 def test_successful_official_feed_is_unchanged(self):
  body=io.BytesIO(b'<rss><channel>official feed</channel></rss>')
  with patch.object(feeds.urllib.request,'urlopen',return_value=body) as request:
   self.assertEqual(feeds.fetch(feeds.URLS['travel'][1]),b'<rss><channel>official feed</channel></rss>')
   self.assertEqual(request.call_count,1)

if __name__=='__main__':unittest.main()
