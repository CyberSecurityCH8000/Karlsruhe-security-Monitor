import json, pathlib, sys, tempfile, unittest
from unittest.mock import patch
sys.path.insert(0,str(pathlib.Path(__file__).parents[1]/'scripts'))
import travel_opendata as aa
import refresh_public_data as feeds

class OpenData(unittest.TestCase):
 def setUp(self):
  self.rows={str(100+i):dict(lastModified=1798107966,effective=1798107900,title='Country '+str(i),countryName='Country '+str(i),countryCode=chr(65+i//26)+chr(65+i%26),iso3CountryCode='X'+chr(65+i//26)+chr(65+i%26),warning=False,partialWarning=False,situationWarning=False,situationPartWarning=False) for i in range(150)}
  self.calls=[]
 def fetch(self,url):
  self.calls.append(url)
  if url==aa.SOURCE:return json.dumps({'response':dict(self.rows,lastModified=1787576330,contentList=list(self.rows))}).encode()
  key=url.rsplit('/',1)[1]
  return json.dumps({'response':{key:dict(self.rows[key],content='<h2>Full original</h2>',lastChanges='Original changes',disclaimer='Original disclaimer'),'contentList':[key]}}).encode()
 def test_complete_real_source_times_and_cache(self):
  d=aa.collect(self.fetch)
  self.assertEqual(len(d['updates']),150);self.assertEqual(d['countryCount'],150)
  self.assertNotEqual(d['sourceTime'],d['indexSourceTime']);self.assertIn('2026-12-24',d['sourceTime'])
  self.assertEqual(d['updates'][0]['content'],'<h2>Full original</h2>')
  self.calls=[];self.assertEqual(aa.collect(self.fetch,d),d);self.assertEqual(self.calls,[aa.SOURCE])
  self.rows['100']['lastModified']+=1;self.calls=[];d2=aa.collect(self.fetch,d)
  self.assertEqual(len(self.calls),2);self.assertEqual(d2['updates'][0]['id'],'100')
 def test_country_label_difference_does_not_change_identity(self):
  expected=self.rows['100']; row=dict(expected,countryName='Canonical name',content='full',disclaimer='terms',lastChanges='changes')
  self.assertEqual(aa.detail(row,expected)['countryName'],'Canonical name')
  row['warning']=True
  with self.assertRaises(ValueError):aa.detail(row,expected)
 def test_empty_disabled_html_and_truncated_rejected(self):
  for raw in (b'{}',b'{"response":{}}',b'<html>Enodia Verification</html>'):
   with self.subTest(raw=raw),self.assertRaises(ValueError):aa.collect(lambda _:raw)
  del self.rows['100']
  with self.assertRaisesRegex(ValueError,'incomplete'):aa.collect(self.fetch)
 def test_duplicate_flags_future_and_missing_metadata_rejected(self):
  for field,value in [('countryCode',self.rows['101']['countryCode']),('warning','false'),('lastModified',4102444800),('iso3CountryCode',None)]:
   old=self.rows['100'][field];self.rows['100'][field]=value
   with self.subTest(field=field),self.assertRaises(ValueError):aa.collect(self.fetch)
   self.rows['100'][field]=old
 def test_missing_detail_and_version_mismatch_rejected(self):
  for response in ({'response':{}},{'response':{'100':dict(self.rows['100'],lastModified=1798107967,content='x',disclaimer='x',lastChanges='x')}},{'response':{'100':dict(self.rows['100'],content='',disclaimer='x',lastChanges='x')}}):
   def fetch(url):return json.dumps(response).encode() if url.endswith('/100') else self.fetch(url)
   with self.assertRaises(ValueError):aa.collect(fetch)
 def test_failure_retains_last_good_file_and_does_not_mark_success(self):
  with tempfile.TemporaryDirectory() as root,patch.object(feeds,'ROOT',pathlib.Path(root)),patch.object(feeds,'fetch',side_effect=feeds.SourceVerificationRequired('access challenge')):
   f=pathlib.Path(root)/'travel-updates.json';f.write_text('{"updated_at":"2026-12-21T14:45:25Z"}')
   old=f.read_bytes();_,status=feeds.refresh_one('travel')
   self.assertFalse(status['ok']);self.assertEqual(f.read_bytes(),old);self.assertIn('documented OpenData fallback failed',status['error'])
 def test_successful_fallback_records_actual_source(self):
  def fetch(url):
   if url==feeds.URLS['travel'][1]:raise feeds.SourceVerificationRequired('RSS challenge')
   return self.fetch(url)
  with tempfile.TemporaryDirectory() as root,patch.object(feeds,'ROOT',pathlib.Path(root)),patch.object(feeds,'fetch',side_effect=fetch):
   _,status=feeds.refresh_one('travel');d=json.loads((pathlib.Path(root)/'travel-updates.json').read_text())
   self.assertTrue(status['ok']);self.assertEqual(status['source'],aa.SOURCE);self.assertEqual(d['countryCount'],150)
   self.assertEqual(d['sourceTime'],status['sourceTime']);self.assertNotEqual(d['sourceTime'],d['retrievedAt'])
 def test_recovered_rss_never_downgrades_complete_country_coverage(self):
  rss=b'<rss><channel><item><title>Recent update</title><link>https://www.auswaertiges-amt.de/de/example</link></item></channel></rss>'
  previous=aa.collect(self.fetch);previous['updated_at']='2026-12-27T10:00:00Z'
  for blocked in (False,True):
   with self.subTest(blocked=blocked),tempfile.TemporaryDirectory() as root:
    path=pathlib.Path(root)/'travel-updates.json';path.write_text(json.dumps(previous));old=path.read_bytes()
    def fetch(url):
     if url==feeds.URLS['travel'][1]:return rss
     if blocked:raise ValueError('OpenData unavailable')
     return self.fetch(url)
    with patch.object(feeds,'ROOT',pathlib.Path(root)),patch.object(feeds,'fetch',side_effect=fetch):
     _,status=feeds.refresh_one('travel')
    if blocked:
     self.assertFalse(status['ok']);self.assertEqual(path.read_bytes(),old)
     self.assertEqual(status['lastSuccessfulAt'],previous['updated_at'])
    else:
     d=json.loads(path.read_text());self.assertTrue(status['ok'])
     self.assertEqual(d['type'],'complete_official_country_details');self.assertEqual(d['countryCount'],150)
     self.assertEqual(d['sourceTime'],previous['sourceTime']);self.assertEqual(status['source'],aa.SOURCE)
if __name__=='__main__':unittest.main()
