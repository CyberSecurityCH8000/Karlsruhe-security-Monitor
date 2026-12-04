import datetime as dt,json,pathlib,sys,unittest,tempfile
from unittest.mock import patch
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'scripts'))
from utility_publications import parse
import refresh_public_data as pipeline
class UtilityTests(unittest.TestCase):
 def html(self,date='22.09.26',url='/netze/aktuelles/meldungen/strom.php',summary='Versorgung wurde wiederhergestellt.'):
  return f'<h1>Störungsmeldung</h1><article data-url="{url}"><picture><img src="x"><source srcset="x"></picture><div class="listEntryDate">{date}</div><h2>Strommeldung</h2><div class="listEntryDescription"><b>{summary}</b></div></article>'.encode()
 def test_day_precision_and_restoration_not_current(self):
  x=parse(self.html()+self.html());self.assertEqual(len(x['items']),1);self.assertEqual(x['newestPublishedDate'],'2026-09-22');self.assertIsNone(x['sourceTime']);self.assertIsNone(x['items'][0]['publishedAt']);self.assertEqual(x['items'][0]['status'],'restoration-published');self.assertEqual(x['items'][0]['sector'],'electricity');self.assertIn('keine vollständige',x['scope'])
  self.assertEqual(parse(self.html(summary='Prüfung läuft.'))['items'][0]['status'],'not-assessed')
 def test_changed_structure_date_link_fail_closed(self):
  for raw in [b'<html>temporary failure</html>',self.html(date='31.02.26'),self.html(date='01.01.99'),self.html(url='https://example.org/strom.php'),self.html(url='https://user:secret@www.netzservice-swka.de/netze/aktuelles/meldungen/a.php'),self.html(url='/netze/aktuelles/meldungen/a.php?token=x'),self.html().replace(b'</article>',b'')]:
   with self.subTest(raw=raw),self.assertRaises(ValueError):parse(raw)
 def test_real_pipeline_atomic_last_good_on_failure(self):
  with tempfile.TemporaryDirectory() as name:
   root=pathlib.Path(name)
   with patch.object(pipeline,'ROOT',root),patch.object(pipeline,'fetch',return_value=self.html()):
    kind,result=pipeline.refresh_one('utility-publications');self.assertTrue(result['ok']);before=(root/'utility-publications.json').read_bytes();self.assertIsNone(result['sourceTime'])
   for failing in [b'<html>bad gateway</html>',self.html(url='https://example.org/a')]:
    with patch.object(pipeline,'ROOT',root),patch.object(pipeline,'fetch',return_value=failing):
     _,result=pipeline.refresh_one('utility-publications');self.assertFalse(result['ok']);self.assertTrue(result['retained']);self.assertEqual((root/'utility-publications.json').read_bytes(),before)
if __name__=='__main__':unittest.main()
