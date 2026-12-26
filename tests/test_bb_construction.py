import copy,gzip,json,pathlib,sys,tempfile,unittest,datetime as dt
from unittest.mock import patch
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'scripts'))
from refresh_bb_construction import normalize,refresh,refresh_due,URL,CRS

def fixture():
 return {'type':'FeatureCollection','crs':CRS,'timeStamp':'2026-12-26T20:00:00Z','numberMatched':1,'numberReturned':1,'links':[], 'features':[{'type':'Feature','srsName':CRS,'id':'official-one','properties':{'ID':'one','Art':'Bauabschnitt','Baustellen_Beginn':'2026-12-01','Baustellen_Ende':'2028-01-01','Ortsangabe':'Original-Ort','Straßenummner':'B1','Verkehrsinformation':'Original-Regelung','Status_Fahrstreifen':'Original-Richtung','Zeitstempel':'2026-12-20'},'geometry':{'type':'LineString','coordinates':[[13.4,52.4],[13.5,52.5]]}}]}
class Reply:
 status=200
 def __init__(self,body):self.body=body
 def __enter__(self):return self
 def __exit__(self,*args):pass
 def geturl(self):return URL
 def read(self,n):return self.body[:n]
class Tests(unittest.TestCase):
 def test_originals_counts_crs_and_dates(self):
  raw=fixture();x=normalize(raw,'2026-12-26T21:00:00Z');self.assertEqual(x['data'],raw);self.assertIsNone(x['sourceTime']);self.assertEqual(x['responseTime'],raw['timeStamp']);self.assertFalse(x['gps'])
 def test_invalid_fetches_retain_file(self):
  cases=[{},dict(fixture(),numberMatched=2),dict(fixture(),links=[{'rel':'next'}]),dict(fixture(),crs='EPSG:3857'),dict(fixture(),timeStamp='2999-01-01T00:00:00Z')]
  for change in [lambda x:x['features'].append(copy.deepcopy(x['features'][0])),lambda x:x['features'][0]['geometry']['coordinates'][0].__setitem__(1,999),lambda x:x['features'][0]['properties'].__setitem__('Baustellen_Ende','2020-01-01'),lambda x:x['features'][0]['properties'].__setitem__('Zeitstempel','2026-02-30'),lambda x:x['features'][0]['properties'].pop('Verkehrsinformation')]:
   x=fixture();change(x);cases.append(x)
  with tempfile.TemporaryDirectory() as d:
   p=pathlib.Path(d)/'bb.json.gz';p.write_bytes(b'last confirmed')
   for raw in cases:
    with self.assertRaises((ValueError,TypeError)):refresh(p,lambda *a,**k:Reply(json.dumps(raw).encode()))
    self.assertEqual(p.read_bytes(),b'last confirmed')
   with self.assertRaises(TimeoutError):refresh(p,lambda *a,**k:(_ for _ in ()).throw(TimeoutError()))
   self.assertEqual(p.read_bytes(),b'last confirmed')
 def test_atomic_gzip(self):
  with tempfile.TemporaryDirectory() as d:
   p=pathlib.Path(d)/'bb.json.gz';x=refresh(p,lambda *a,**k:Reply(json.dumps(fixture()).encode()));self.assertEqual(json.loads(gzip.decompress(p.read_bytes())),x)
 def test_recent_valid_snapshot_is_not_downloaded_or_retimed(self):
  with tempfile.TemporaryDirectory() as d:
   p=pathlib.Path(d)/'bb.json.gz';x=normalize(fixture(),dt.datetime.now(dt.timezone.utc).isoformat());p.write_bytes(gzip.compress(json.dumps(x).encode()));before=p.read_bytes()
   with patch('refresh_bb_construction.refresh') as request:result=refresh_due(p);request.assert_not_called()
   self.assertEqual(p.read_bytes(),before);self.assertEqual(result['retrievedAt'],x['retrievedAt'])
 def test_expired_or_invalid_snapshot_reacquired(self):
  with tempfile.TemporaryDirectory() as d:
   p=pathlib.Path(d)/'bb.json.gz';p.write_bytes(b'broken')
   with patch('refresh_bb_construction.refresh',return_value={'fresh':True}) as request:self.assertEqual(refresh_due(p),{'fresh':True});request.assert_called_once_with(p)
if __name__=='__main__':unittest.main()
