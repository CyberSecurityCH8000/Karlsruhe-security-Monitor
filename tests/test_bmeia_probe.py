import json
from pathlib import Path
import sys
import unittest
sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'scripts'))
from bmeia_probe import parse, MARKER
RAW=(Path(__file__).parent/'fixtures/bmeia-countries.html').read_bytes()
AT='2026-12-13T09:56:00+00:00'
class BMEIA(unittest.TestCase):
 def test_actual_records_keep_unknown_source_time_and_independent_authority(self):
  d=parse(RAW, AT)
  self.assertEqual(len(d['items']),2);self.assertIsNone(d['sourceTime'])
  self.assertFalse(d['productionIntegration']);self.assertFalse(d['pushEnabled'])
  self.assertEqual(d['items'][0]['sourceId'],'0');self.assertIsNone(d['items'][0]['countryCode'])
  self.assertEqual(d['authority'],'BMEIA Austria');self.assertEqual(d['retrievedAt'],AT)
 def test_missing_ambiguous_truncated_and_executable_data_rejected(self):
  for raw in [b'<html/>',RAW+RAW,RAW[:RAW.index(b'}')],(MARKER+'alert(1);').encode()]:
   with self.subTest(raw=raw[:20]),self.assertRaises((ValueError,UnicodeDecodeError)):
    parse(raw,AT)
 def test_foreign_links_unknown_levels_and_boolean_levels_rejected(self):
  row={'security':4,'securityPartial':0,'title':'Afghanistan','link':'/reise-services/reiseinformation/land/afghanistan'}
  for key,val in [('link','//attacker.example/x'),('link','/reise-services/reiseinformation/land/../x'),('security',5),('security',True),('securityPartial',True),('title','')]:
   with self.subTest(key=key,val=val),self.assertRaises(ValueError):
    parse((MARKER+json.dumps({'AF':{**row,key:val}})+';').encode(),AT)
 def test_offsetless_retrieval_and_oversized_document_rejected(self):
  with self.assertRaises(ValueError):parse(RAW,'2026-12-13T10:56:00')
  with self.assertRaises(ValueError):parse(b' '*4_000_001,AT)
if __name__=='__main__':unittest.main()
