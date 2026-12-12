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
 def table(self,rows):
  header='<tr>'+''.join('<th>'+s+'</th>'for s in ['Datum','Von','Bis','Thema','PLZ','Versammlungsort','Aufzugsstrecke'])+'</tr>'
  return ('<table>'+header+''.join('<tr>'+''.join('<td>'+s+'</td>'for s in row)+'</tr>'for row in rows)+'</table>').encode()
 def test_long_term_announcements_keep_dates_ids_and_scope(self):
  rows=[['17.08.2034','10:00','12:00','Langfristige Versammlung','10117','Platz',''],['01.02.2027','09:00','10:00','Wintertermin','10117','Platz','']]
  now=datetime(2026,12,12,13,0,tzinfo=ZoneInfo('Europe/Berlin'));d=parse(self.table(rows+rows),now)
  self.assertEqual(len(d['events']),2);self.assertEqual(d['windowEnd'],'2034-08-17');self.assertEqual(d['events'][0]['start'],'2034-08-17T10:00:00+02:00')
  self.assertEqual(d['events'][0]['state'],'Berlin');self.assertIsNone(d['events'][0]['sourceTime']);self.assertIsNone(d['events'][0]['lat']);self.assertIn('Andere Städte',d['coverage'])
  again=parse(self.table(rows),now);self.assertEqual([x['id']for x in d['events']],[x['id']for x in again['events']])
 def test_expired_unknown_time_and_no_guessed_overnight_end(self):
  rows=[['11.12.2026','09:00','10:00','Gestern','10117','Platz',''],['12.12.2026','09:00','10:00','Abgelaufen','10117','Platz',''],['12.12.2026','unbekannt','','Ohne Uhrzeit','10117','Platz',''],['12.12.2026','23:00','01:00','Widersprüchliches Ende','10117','Platz','']]
  d=parse(self.table(rows),datetime(2026,12,12,13,0,tzinfo=ZoneInfo('Europe/Berlin')))
  self.assertEqual([x['title']for x in d['events']],['Ohne Uhrzeit','Widersprüchliches Ende']);self.assertEqual(d['events'][0]['start'],'12.12.2026 unbekannt');self.assertIsNone(d['events'][1]['endsAt'])
 def test_oversized_valid_source_fails_instead_of_truncating(self):
  row=['01.02.2027','10:00','12:00','Versammlung','10117','Platz','']
  with self.assertRaisesRegex(ValueError,'5000-row budget'):parse(self.table([row]*5001),datetime(2026,12,12,tzinfo=ZoneInfo('Europe/Berlin')))
 def test_missing_place_keeps_published_route_without_inventing_location(self):
  rows=[['17.08.2034','14:00','20:00','Ankündigung','','','Originalstraße A - B'],['01.02.2027','10:00','12:00','Ort offen','','','']]
  d=parse(self.table(rows),datetime(2026,12,12,tzinfo=ZoneInfo('Europe/Berlin')))
  self.assertEqual(len(d['events']),2);self.assertEqual(d['events'][0]['location'],'');self.assertEqual(d['events'][0]['routeText'],'Originalstraße A - B');self.assertIsNone(d['events'][0]['lat']);self.assertEqual(d['windowEnd'],'2034-08-17')
if __name__=='__main__':unittest.main()
