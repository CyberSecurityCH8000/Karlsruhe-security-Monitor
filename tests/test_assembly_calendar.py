import sys,pathlib,unittest,datetime as dt
sys.path.insert(0,str(pathlib.Path(__file__).parents[1]/'scripts'))
from assembly_calendar import parse,collect,SOURCE,PAGE
RAW=('BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nUID:2945@keepkarlsruheboring.org\r\nSUMMARY:Für ein AfD-Verbotsverfahren!\r\nDTSTAMP:20261227T195805Z\r\nDTSTART:20261228T105500Z\r\nDTEND:20261228T113000Z\r\nLOCATION:Karlsruhe\\, Bundesverfassungsgericht\\, Schlossbezirk 3\r\nSTATUS:CONFIRMED\r\nDESCRIPTION:für 33\\nMinuten\r\nURL:'+PAGE+'\r\nGEO:49.0127;8.40133\r\nBEGIN:VALARM\r\nACTION:DISPLAY\r\nTRIGGER:-PT1H\r\nEND:VALARM\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n').encode()
NOW=dt.datetime(2026,12,27,20,0,tzinfo=dt.timezone.utc)
class Calendar(unittest.TestCase):
 def test_actual_contract_without_false_publication_or_coordinates(self):
  e=parse(RAW);self.assertEqual(e['start'],'2026-12-28T10:55:00+00:00');self.assertEqual(e['endsAt'],'2026-12-28T11:30:00+00:00');self.assertTrue(e['endConflict']);self.assertIsNone(e['sourceTime']);self.assertIsNone(e['lat']);self.assertIsNone(e['lon']);self.assertIn('keine amtliche',e['classification'])
 def test_folded_lines_and_stable_uid_date_identity(self):
  e=parse(RAW);fold=RAW.replace(b'SUMMARY:',b'SUMMARY:').replace(b'verfahren!',b'ver\r\n\tfahren!');self.assertEqual(e,parse(fold));self.assertNotEqual(e['id'],parse(RAW.replace(b'20261228T105500',b'20261229T105500').replace(b'20261228T113000',b'20261229T113000'))['id'])
 def test_reject_partial_html_duplicate_recurrence_timezone_wrong_identity(self):
  for bad in [b'<html>blocked</html>',RAW.replace(b'END:VEVENT',b''),RAW.replace(b'DTEND:',b'DTSTART:20261228T105500Z\r\nDTEND:'),RAW.replace(b'GEO:',b'RRULE:FREQ=WEEKLY\r\nGEO:'),RAW.replace(b'DTSTART:',b'DTSTART;TZID=Europe/Berlin:'),RAW.replace(PAGE.encode(),b'https://example.test/'),RAW.replace(b'20261228T113000',b'20261228T103000')]:
   with self.subTest(bad=bad[:40]),self.assertRaises(ValueError):parse(bad)
 def test_ttl_does_not_create_new_check_or_retrieval(self):
  d=collect(lambda u:RAW,clock=lambda:NOW);again=collect(lambda u:self.fail('unnecessary request'),d,lambda:NOW+dt.timedelta(minutes=59));self.assertIs(again,d);self.assertEqual(again['retrievedAt'],NOW.isoformat())
 def test_failure_retains_all_original_times_and_recovery(self):
  old=collect(lambda u:RAW,clock=lambda:NOW)
  def broken(u):raise OSError('unavailable')
  fail=collect(broken,old,lambda:NOW+dt.timedelta(hours=2));self.assertFalse(fail['ok']);self.assertEqual(fail['events'],old['events']);self.assertEqual(fail['retrievedAt'],old['retrievedAt']);self.assertNotEqual(fail['checkedAt'],old['checkedAt']);new=collect(lambda u:RAW,fail,lambda:NOW+dt.timedelta(hours=3));self.assertTrue(new['ok']);self.assertEqual(new['events'],old['events'])
 def test_poisoned_previous_never_retained(self):
  old=collect(lambda u:RAW,clock=lambda:NOW);old['events'][0]['url']='javascript:invalid';d=collect(lambda u:b'broken',old,lambda:NOW+dt.timedelta(hours=2));self.assertEqual(d['events'],[]);self.assertIsNone(d['retrievedAt'])
 def test_future_generated_time_does_not_become_publication(self):
  d=collect(lambda u:RAW.replace(b'DTSTAMP:20261227T195805Z',b'DTSTAMP:20261229T195805Z'),clock=lambda:NOW);self.assertFalse(d['ok']);self.assertIsNone(d['retrievedAt'])
 def test_cancelled_status_is_preserved(self):self.assertEqual(parse(RAW.replace(b'STATUS:CONFIRMED',b'STATUS:CANCELLED'))['providerStatus'],'CANCELLED')
class Pipeline(unittest.TestCase):
 def test_berlin_failure_keeps_calendar_independent_and_original_berlin_clock(self):
  import tempfile,json
  from unittest.mock import patch
  import refresh_public_data as rp
  berlin={'events':[dict(id='berlin-fixture',title='Official fixture',city='Berlin',start='2026-12-28T10:00:00+01:00',location='Originalplatz',url='https://www.berlin.de/polizei/fixture')],'coverage':'Berlin fixture','sourceTime':None}
  with tempfile.TemporaryDirectory() as tmp:
   root=pathlib.Path(tmp);current=[NOW]
   def collector(fetch,previous=None):return collect(fetch,previous,lambda:current[0])
   def net(url):return RAW if url==SOURCE else b'primary'
   with patch.object(rp,'ROOT',root),patch.object(rp,'now',side_effect=lambda:current[0].isoformat()),patch('assembly_calendar.collect',side_effect=collector),patch.object(rp,'fetch',side_effect=net):
    with patch.object(rp,'parse',return_value=berlin.copy()):
     _,status=rp.refresh_one('demonstrations')
    self.assertTrue(status['ok']);first=json.loads((root/'demonstrations.json').read_text());current[0]+=dt.timedelta(hours=2)
    with patch.object(rp,'parse',side_effect=ValueError('Berlin partial response')):
     _,status=rp.refresh_one('demonstrations')
    failed=json.loads((root/'demonstrations.json').read_text());self.assertFalse(status['ok']);self.assertEqual(status['lastSuccessfulAt'],first['updated_at']);self.assertTrue(status['retained']);self.assertEqual(failed['updated_at'],first['updated_at']);self.assertEqual(failed['retrievedAt'],first['retrievedAt']);self.assertEqual(failed['events'],first['events']);self.assertFalse(failed['berlinStatus']['ok']);self.assertTrue(failed['calendar']['ok']);self.assertEqual(failed['calendar']['retrievedAt'],current[0].isoformat())
    current[0]+=dt.timedelta(minutes=1)
    with patch.object(rp,'parse',return_value=berlin.copy()):
     _,status=rp.refresh_one('demonstrations')
    recovered=json.loads((root/'demonstrations.json').read_text());self.assertTrue(status['ok']);self.assertTrue(recovered['berlinStatus']['ok']);self.assertNotEqual(recovered['updated_at'],first['updated_at']);self.assertEqual(recovered['calendar'],failed['calendar'])
 def test_initial_berlin_failure_or_poisoned_archive_cannot_invent_primary_success(self):
  import tempfile,json
  from unittest.mock import patch
  import refresh_public_data as rp
  for previous in [None,dict(source=rp.URLS['demonstrations'][1],updated_at=NOW.isoformat(),events=[dict(id='bad',title='bad',city='Berlin',start='x',location='x',url='javascript:invalid')])]:
   with self.subTest(previous=previous),tempfile.TemporaryDirectory() as tmp:
    root=pathlib.Path(tmp)
    if previous is not None:(root/'demonstrations.json').write_text(json.dumps(previous))
    with patch.object(rp,'ROOT',root),patch.object(rp,'now',return_value=NOW.isoformat()),patch.object(rp,'parse',side_effect=ValueError('invalid primary')),patch.object(rp,'fetch',return_value=RAW),patch('assembly_calendar.collect',side_effect=lambda fetch,prior:collect(fetch,prior,lambda:NOW)):
     _,status=rp.refresh_one('demonstrations')
    d=json.loads((root/'demonstrations.json').read_text());self.assertFalse(status['ok']);self.assertFalse(status['retained']);self.assertIsNone(status['lastSuccessfulAt']);self.assertIsNone(d['updated_at']);self.assertIsNone(d['retrievedAt']);self.assertEqual(d['events'],[]);self.assertTrue(d['calendar']['ok'])
 def test_partial_calendar_failure_preserves_berlin_and_calendar_original_clock(self):
  import tempfile,json
  from unittest.mock import patch
  import refresh_public_data as rp
  with tempfile.TemporaryDirectory() as tmp:
   root=pathlib.Path(tmp)
   current=[NOW]
   def fetch(url):
    if url==SOURCE:return RAW
    return b'official-primary-fixture'
   def collector(fetch,previous=None):return collect(fetch,previous,lambda:current[0])
   with patch.object(rp,'ROOT',root),patch.object(rp,'parse',return_value={'events':[{'id':'berlin-fixture'}]}),patch.object(rp,'now',side_effect=lambda:current[0].isoformat()),patch('assembly_calendar.collect',side_effect=collector),patch.object(rp,'fetch',side_effect=fetch):
    kind,status=rp.refresh_one('demonstrations');self.assertTrue(status['ok']);first=json.loads((root/'demonstrations.json').read_text());self.assertEqual(first['calendar']['retrievedAt'],NOW.isoformat())
    current[0]+=dt.timedelta(hours=2)
    def failure(url):
     if url==SOURCE:raise OSError('calendar unavailable')
     return b'official-primary-fixture'
    with patch.object(rp,'fetch',side_effect=failure):
     kind,status=rp.refresh_one('demonstrations')
    after=json.loads((root/'demonstrations.json').read_text());self.assertTrue(status['ok']);self.assertEqual(after['events'],first['events']);self.assertFalse(after['calendar']['ok']);self.assertEqual(after['calendar']['retrievedAt'],first['calendar']['retrievedAt']);self.assertEqual(after['calendar']['events'],first['calendar']['events'])
if __name__=='__main__':unittest.main()

