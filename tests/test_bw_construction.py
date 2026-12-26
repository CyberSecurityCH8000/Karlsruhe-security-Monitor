import gzip
import copy, json, pathlib, sys, tempfile, unittest
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'scripts'))
from refresh_bw_construction import normalize,refresh,URL
STAMP='2026-12-26T04:00:00+00:00'
def fixture():
 return {'type':'FeatureCollection','features':[{'type':'Feature','properties':{'id':'one','description':'Original','street':'B31','direction':'ONE_DIRECTION','reference':'MobiData BW','type':'CONSTRUCTION','starttime':'2026-12-01T00:00:00+01:00','endtime':'2027-01-01T00:00:00+01:00'},'geometry':{'type':'LineString','coordinates':[[8.4,49],[8.5,49.1]]}}]}
class Reply:
 status=200
 def __init__(self,body):self.body=body
 def __enter__(self):return self
 def __exit__(self,*args):pass
 def geturl(self):return URL
 def read(self,n):return self.body[:n]
class Tests(unittest.TestCase):
 def test_originals_and_unknown_source_clock(self):
  raw=fixture();x=normalize(raw,STAMP);self.assertEqual(x['data'],raw);self.assertIsNone(x['sourceTime']);self.assertFalse(x['gps'])
 def test_reject_bad_snapshots_and_preserve_file(self):
  bad=[{}, {'type':'FeatureCollection','features':[]}]
  for mutate in [lambda x:x['features'].append(copy.deepcopy(x['features'][0])),lambda x:x['features'][0]['geometry']['coordinates'][0].__setitem__(1,999),lambda x:x['features'][0]['properties'].__setitem__('endtime','2020-01-01T00:00:00+01:00'),lambda x:x['features'][0]['properties'].__setitem__('starttime','2026-12-01T00:00:00')]:
   x=fixture();mutate(x);bad.append(x)
  with tempfile.TemporaryDirectory() as d:
   target=pathlib.Path(d)/'snapshot.json';target.write_text('last good')
   for x in bad:
    with self.assertRaises((ValueError,TypeError)):refresh(target,lambda *a,**k:Reply(json.dumps(x).encode()))
    self.assertEqual(target.read_text(),'last good')
   with self.assertRaises(Exception):refresh(target,lambda *a,**k:(_ for _ in ()).throw(TimeoutError()))
   self.assertEqual(target.read_text(),'last good')
 def test_atomic_success(self):
  with tempfile.TemporaryDirectory() as d:
   p=pathlib.Path(d)/'snapshot.json';refresh(p,lambda *a,**k:Reply(json.dumps(fixture()).encode()));self.assertEqual(json.loads(p.read_bytes())['featureCount'],1)
 def test_gzip_and_failed_refresh_retains_original(self):
  with tempfile.TemporaryDirectory() as d:
   p=pathlib.Path(d)/'snapshot.json.gz';refresh(p,lambda *a,**k:Reply(json.dumps(fixture()).encode()));before=p.read_bytes();self.assertEqual(json.loads(gzip.decompress(before))['featureCount'],1)
   with self.assertRaises(ValueError):refresh(p,lambda *a,**k:Reply(b'{}'))
   self.assertEqual(p.read_bytes(),before)
if __name__=='__main__':unittest.main()
