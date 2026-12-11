import io,json,pathlib,sys,tempfile,unittest,urllib.error
from contextlib import redirect_stdout
from unittest.mock import patch
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'scripts'))
import refresh_public_data as feeds

class TimeoutRetryTests(unittest.TestCase):
 def response(self,raw=b'official data'):
  response=unittest.mock.MagicMock();response.__enter__.return_value.read.return_value=raw
  return response
 def test_direct_and_wrapped_timeout_recover_with_exact_source(self):
  for error in (TimeoutError('timed out'),urllib.error.URLError(TimeoutError('timed out'))):
   with self.subTest(error=type(error).__name__),patch.object(feeds.urllib.request,'urlopen',side_effect=[error,self.response()])as request,redirect_stdout(io.StringIO()):
    self.assertEqual(feeds.fetch(feeds.URLS['gdacs'][1]),b'official data')
    self.assertEqual(request.call_count,2)
    self.assertEqual([x.args[0].full_url for x in request.call_args_list],[feeds.URLS['gdacs'][1]]*2)
    self.assertTrue(all(x.kwargs['timeout']==35 for x in request.call_args_list))
 def test_second_timeout_propagates_without_third_request(self):
  with patch.object(feeds.urllib.request,'urlopen',side_effect=TimeoutError('timed out'))as request,redirect_stdout(io.StringIO()):
   with self.assertRaises(TimeoutError):feeds.fetch(feeds.URLS['gdacs'][1])
   self.assertEqual(request.call_count,2)
 def test_rate_limit_forbidden_and_other_failures_never_retried(self):
  errors=[urllib.error.HTTPError(feeds.URLS['gdacs'][1],code,'error',{},None)for code in(429,403,503)]
  errors.append(urllib.error.URLError('DNS failure'))
  for error in errors:
   with self.subTest(error=str(error)),patch.object(feeds.urllib.request,'urlopen',side_effect=error)as request:
    with self.assertRaises(urllib.error.URLError):feeds.fetch(feeds.URLS['gdacs'][1])
    self.assertEqual(request.call_count,1)
 def test_other_sources_keep_one_attempt(self):
  with patch.object(feeds.urllib.request,'urlopen',side_effect=TimeoutError('timed out'))as request:
   with self.assertRaises(TimeoutError):feeds.fetch(feeds.URLS['nina'][1])
   self.assertEqual(request.call_count,1)
 def test_success_and_oversize_keep_existing_contract(self):
  for raw,expected in [(b'ok',b'ok'),(b'x'*16_000_001,None)]:
   with patch.object(feeds.urllib.request,'urlopen',return_value=self.response(raw))as request:
    if expected is None:
     with self.assertRaises(ValueError):feeds.fetch(feeds.URLS['gdacs'][1])
    else:self.assertEqual(feeds.fetch(feeds.URLS['gdacs'][1]),expected)
    self.assertEqual(request.call_count,1)
 def test_repeated_timeout_preserves_actual_last_good_bytes_and_time(self):
  with tempfile.TemporaryDirectory()as tmp,patch.object(feeds,'ROOT',pathlib.Path(tmp)):
   p=pathlib.Path(tmp)/'global-disasters.json';before=b'{"updated_at":"2026-12-11T09:35:01+00:00","events":[]}'
   p.write_bytes(before)
   with patch.object(feeds.urllib.request,'urlopen',side_effect=TimeoutError('timed out')),redirect_stdout(io.StringIO()):
    kind,status=feeds.refresh_one('gdacs')
   self.assertFalse(status['ok']);self.assertTrue(status['retained'])
   self.assertEqual(status['lastSuccessfulAt'],'2026-12-11T09:35:01+00:00')
   self.assertEqual(p.read_bytes(),before)

if __name__=='__main__':unittest.main()
