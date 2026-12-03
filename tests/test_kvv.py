import json,sys,tempfile,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from kvv import collect,refresh
class KVVTests(unittest.TestCase):
 def fetch(self,url):
  if 'detailID'not in url:return ('<main>'+''.join('<a href="?detailID='+str(i)+'">Linie 4</a>'for i in range(3))+'</main>').encode()
  return '<main>Linie 4 Waldstadt Zentrum: Haltestelle entfällt. Alternative: Fächerbad. <a href="https://projekte.kvv-efa.de/a.pdf">Ersatzfahrplan</a><script>hidden</script></main>'.encode()
 def test_full_details_links_and_no_fake_geometry(self):
  d=collect(self.fetch);self.assertEqual(len(d['items']),6)
  x=d['items'][0];self.assertTrue(x['local']);self.assertIn('Fächerbad',x['text']);self.assertNotIn('hidden',x['text']);self.assertIsNone(x['sourceTime']);self.assertEqual(x['links'][0]['label'],'Ersatzfahrplan');self.assertEqual(x['positionType'],'none')
 def test_index_failure_preserves_previous_bytes(self):
  with tempfile.TemporaryDirectory()as tmp:
   root=Path(tmp);self.assertTrue(refresh(self.fetch,root));before=(root/'kvv-notices.json').read_bytes()
   self.assertFalse(refresh(lambda u:b'<main>unavailable</main>',root));self.assertEqual((root/'kvv-notices.json').read_bytes(),before);self.assertFalse(json.loads((root/'kvv-source-status.json').read_text())['ok'])
 def test_removed_detail_preserves_original_age(self):
  old=collect(self.fetch)
  def gone(url):return b'<main>Diese Meldung existiert nicht mehr</main>'if 'detailID'in url else self.fetch(url)
  new=collect(gone,old);self.assertTrue(new['items'][0]['retained']);self.assertEqual(new['items'][0]['retrievedAt'],old['items'][0]['retrievedAt'])
