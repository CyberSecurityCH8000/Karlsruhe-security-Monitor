import gzip,json,sys,tempfile,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from export_construction import export
class RoadExportTests(unittest.TestCase):
 def make(self,p):
  (p/'web-static/germany').mkdir(parents=True);(p/'research/updates').mkdir(parents=True)
  geom={'type':'LineString','coordinates':[[8.123456789,49.123456789],[8.2,49.2]]}
  row={'id':'official','title':'road','impact':'works','sourceId':'bw-roads','license':'CC BY4.0','sources':['https://official.example/'],'geometryKind':'official','geometry':geom}
  data={'sources':[{'id':'bw-roads','name':'BW'}, {'name':'editorial source'}],'projects':[row,dict(row,id='private',sourceId='kvv-regional-reviewed',title='private editorial')]}
  (p/'web-static/germany/projects.json.gz').write_bytes(gzip.compress(json.dumps(data).encode()));(p/'web-static/germany/cities.json.gz').write_bytes(gzip.compress(json.dumps({'municipalities':[{'ags':'1','name':'City','lat':49,'lon':8}],'license':'public registry'}).encode()));(p/'research/updates/last-check.json').write_text('{"checkedAt":"original-check"}')
  return data,geom
 def test_allowlist_and_exact_original_geometry(self):
  with tempfile.TemporaryDirectory()as tmp:
   p=Path(tmp);d,g=self.make(p);out=p/'out';r=export(p,out);self.assertEqual(r['projects'],1);index=json.loads(gzip.decompress((out/'index.json.gz').read_bytes()));self.assertEqual([x['id']for x in index['projects']],['official']);self.assertEqual(json.loads(gzip.decompress((out/'bw-roads.json.gz').read_bytes()))['geometries']['official'],g);self.assertEqual(index['checkedAt'],'original-check')
 def test_failure_retains_all_prior_outputs(self):
  with tempfile.TemporaryDirectory()as tmp:
   p=Path(tmp);d,g=self.make(p);out=p/'out';export(p,out);before={x.name:x.read_bytes()for x in out.iterdir()};d['projects'][0]['license']='';(p/'web-static/germany/projects.json.gz').write_bytes(gzip.compress(json.dumps(d).encode()))
   with self.assertRaises(ValueError):export(p,out)
   self.assertEqual(before,{x.name:x.read_bytes()for x in out.iterdir()})
