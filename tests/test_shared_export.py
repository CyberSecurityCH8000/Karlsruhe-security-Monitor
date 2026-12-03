import gzip,json,sys,tempfile,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from export_shared_traffic import export
class ExportTests(unittest.TestCase):
 def test_allowlist_preserves_exact_public_stop_and_omits_private_fields(self):
  with tempfile.TemporaryDirectory()as tmp:
   p=Path(tmp);source=p/'in.json';output=p/'out.gz';d={'sourceTime':'original','retrievedAt':'retrieved','secret':'never export','items':[{'id':'x','title':'public','description':'notice','selectors':['private scaffolding'],'stops':[{'coordinates':[8.4,49.0],'name':'Stop'}]}]};source.write_text(json.dumps(d));export(source,output);result=json.loads(gzip.decompress(output.read_bytes()));self.assertNotIn('secret',result);self.assertNotIn('selectors',result['items'][0]);self.assertEqual(result['items'][0]['stops'],d['items'][0]['stops'])
 def test_private_source_reference_rejected_before_output(self):
  with tempfile.TemporaryDirectory()as tmp:
   p=Path(tmp);s=p/'in.json';o=p/'out.gz';s.write_text(json.dumps({'items':[{'title':'private','url':'https://private.goodvenus.example/'}]}));
   with self.assertRaises(ValueError):export(s,o)
   self.assertFalse(o.exists())
