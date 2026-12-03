import gzip,json,sys,tempfile,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from export_route_archive import export
class RouteArchiveExportTests(unittest.TestCase):
 def original(self):
  v={'id':'one','direction':'0','label':'A–B','headsign':'B','geometrySource':'Official original','referenceDate':'20261021','geometry':[[[8,49],[8.1,49]],[[8.2,49],[8.3,49]]],'detourGeometry':[],'missing':['No confirmed connection'],'stops':[{'id':'stop','name':'Original stop','coordinates':[8,49],'status':'served','privateExtra':'omit'}]}
  return {'checkedAt':'2026-10-21','validity':{'kind':'archived-plan','from':'2026-10-21T00:00:00+02:00','until':'2026-10-31T01:00:00+01:00'},'phases':[{'id':'b'},{'id':'c'}],'lines':[{'id':'31','kind':'Bus','color':'#008800','notes':[],'sources':['https://www.kvv.de/'],'privateExtra':'omit','phases':{'b':{'state':'diverted','variants':[v],'omitted':[]},'c':{'inherits':'b'}}}],'privatePage':'never export'}
 def run_export(self,d):
  with tempfile.TemporaryDirectory()as tmp:
   source=Path(tmp)/'data.json';out=Path(tmp)/'out.gz';source.write_text(json.dumps(d));export(source,out);return json.loads(gzip.decompress(out.read_bytes()))
 def test_original_parts_inheritance_and_no_private_fields(self):
  src=self.original();d=self.run_export(src);line=d['lines'][0]
  self.assertEqual(line['phases']['c'],line['phases']['b']);self.assertEqual(line['phases']['c']['variants'][0]['geometry'],src['lines'][0]['phases']['b']['variants'][0]['geometry']);self.assertIn('No confirmed connection',line['phases']['c']['variants'][0]['missing'])
  self.assertNotIn('privatePage',d);self.assertNotIn('privateExtra',json.dumps(d));self.assertEqual(d['validity'],src['validity'])
 def test_invalid_point_and_private_reference_rejected(self):
  d=self.original();d['lines'][0]['phases']['b']['variants'][0]['geometry'][0][0]=[8,999]
  with self.assertRaises(ValueError):self.run_export(d)
  d=self.original();d['lines'][0]['notes']=['Bearer hidden']
  with self.assertRaises(ValueError):self.run_export(d)
 def test_nonarchive_and_cyclic_phase_rejected(self):
  d=self.original();d['validity']['kind']='current'
  with self.assertRaises(ValueError):self.run_export(d)
  d=self.original();d['lines'][0]['phases']['b']={'inherits':'c'}
  with self.assertRaises(ValueError):self.run_export(d)
