import sys,pathlib,unittest
from datetime import datetime
from zoneinfo import ZoneInfo
sys.path.insert(0,str(pathlib.Path(__file__).parents[1]/'scripts'))
from demonstrations import parse
class Demos(unittest.TestCase):
 def test_partial_coverage_dates_and_no_guessed_geometry(self):
  header='<tr>'+''.join('<th>'+s+'</th>'for s in ['Datum','Von','Bis','Thema','PLZ','Versammlungsort','Aufzugsstrecke'])+'</tr>'
  row='<tr><td>03.12.2026</td><td>10:00</td><td>12:00</td><td>Öffentliche Versammlung</td><td>10117</td><td>Platz</td><td>Straße A</td></tr>'
  data=parse(('<table>'+header+row+row+'</table>').encode(),datetime(2026,12,2,22,0,tzinfo=ZoneInfo('Europe/Berlin')))
  self.assertEqual(len(data['events']),1);self.assertEqual(data['events'][0]['start'],'2026-12-03T10:00:00+01:00');self.assertIsNone(data['events'][0]['lat']);self.assertIn('Andere Städte',data['coverage'])
 def test_changed_source_preserves_failure(self):
  with self.assertRaises(ValueError):parse(b'<html>Unavailable</html>')
if __name__=='__main__':unittest.main()
