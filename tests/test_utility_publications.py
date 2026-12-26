import datetime as dt,json,pathlib,sys,unittest,tempfile
from unittest.mock import patch
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'scripts'))
from utility_publications import parse,enrich_recent,restoration_published
import refresh_public_data as pipeline
class UtilityTests(unittest.TestCase):
 def test_full_area_restoration_after_partial_keeps_unknown_time(self):
  wording='Stand 11:20 Uhr. Versorgung in weiten Teilen wiederhergestellt. Seit Freitagmorgen ist das gesamte Gebiet wieder mit Strom versorgt. Ursache war ein Kabelfehler.'
  result=enrich_recent(parse(self.html(date='10.12.26',summary='Prüfung läuft.')),lambda _:self.detail(body=wording),today=dt.date(2026,12,11))
  item=result['items'][0]
  self.assertEqual(item['status'],'restoration-published');self.assertIn(wording,item['summary']);self.assertIsNone(item['publishedAt']);self.assertIsNone(result['sourceTime'])
 def test_full_area_future_negated_partial_and_later_outage_stay_unknown(self):
  for wording in ['Das gesamte Gebiet ist nicht wieder mit Strom versorgt.','Das gesamte Gebiet ist voraussichtlich wieder mit Strom versorgt.','Versorgung wurde teilweise wiederhergestellt.','Versorgung wurde wiederhergestellt. Erneute Stromstörung im Gebiet.','Das gesamte Gebiet ist wieder mit Strom versorgt. Weitere Bereiche sind noch ohne Strom.']:
   with self.subTest(wording=wording):self.assertFalse(restoration_published(wording))
 def test_negative_or_partial_index_wording_is_not_a_restoration(self):
  for wording in ['Stromversorgung nicht wiederhergestellt.','Versorgung nur teilweise wieder hergestellt.','Wiederherstellung wird angestrebt.']:
   with self.subTest(wording=wording):self.assertEqual(parse(self.html(summary=wording))['items'][0]['status'],'not-assessed')
 def detail(self,body='Stand 23:57 Uhr. Versorgung in weiten Teilen wiederhergestellt. Vollständige Behebung läuft.',title='Strommeldung',date='10.12.2026'):
  return f'<div id="pageContent1"><div class="col col1"><p>{date}</p><h1>{title}</h1><p>Prüfung läuft.</p><p>{body}</p></div><div class="col col2">Fremdinhalt</div></div><h2>Weitere Meldungen</h2>Alle Ausfälle beendet.'.encode()
 def test_recent_original_preserves_partial_wording_without_clearance(self):
  data=parse(self.html(date='10.12.26',summary='Prüfung läuft.'))
  result=enrich_recent(data,lambda _:self.detail(),today=dt.date(2026,12,11));item=result['items'][0]
  self.assertIn('weiten Teilen',item['summary']);self.assertIn('Vollständige Behebung läuft',item['summary']);self.assertIn('23:57',item['summary']);self.assertNotIn('Alle Ausfälle',item['summary']);self.assertNotIn('Fremdinhalt',item['summary']);self.assertEqual(item['status'],'not-assessed');self.assertIsNone(result['sourceTime']);self.assertIsNone(item['publishedAt'])
 def test_latest_unknown_archive_keeps_full_restoration_after_seven_days(self):
  data=parse(self.html(date='10.12.26',summary='Prüfung läuft.'));calls=[]
  def fetch(url):
   calls.append(url);return self.detail(body='Seit Freitagmorgen ist das gesamte Gebiet wieder mit Strom versorgt.')
  result=enrich_recent(data,fetch,today=dt.date(2026,12,26))
  self.assertEqual(len(calls),1);self.assertEqual(result['items'][0]['status'],'restoration-published');self.assertIsNone(result['sourceTime']);self.assertIsNone(result['items'][0]['publishedAt'])
 def test_archive_not_refetched_and_limit_bounded(self):
  data=parse(self.html());fetch=lambda _:self.fail('Historic detail must not be fetched')
  enrich_recent(data,fetch,today=dt.date(2026,12,11))
  recent=parse(self.html(date='10.12.26',summary='Prüfung läuft.'));recent['items']*=6
  with self.assertRaises(ValueError):enrich_recent(recent,fetch,today=dt.date(2026,12,11))
 def test_negative_and_partial_restoration_never_promoted(self):
  for wording in ['Stromversorgung nicht wiederhergestellt.','Versorgung nur teilweise wiederhergestellt.','Vollständige Wiederherstellung wird angestrebt.']:
   data=parse(self.html(date='10.12.26',summary='Prüfung läuft.'));data['items'][0]['status']='restoration-published'
   result=enrich_recent(data,lambda _:self.detail(body=wording),today=dt.date(2026,12,11))
   self.assertEqual(result['items'][0]['status'],'not-assessed');self.assertIn(wording,result['items'][0]['summary'])
 def test_recent_mismatched_truncated_or_oversized_detail_rejected(self):
  for raw in [b'<html>Temporary error</html>',self.detail(title='Andere Meldung'),self.detail(date='09.12.2026'),self.detail().replace(b'</div>',b''),self.detail(body='x'*2100)]:
   with self.subTest(raw=raw[:60]),self.assertRaises(ValueError):enrich_recent(parse(self.html(date='10.12.26',summary='Prüfung läuft.')),lambda _:raw,today=dt.date(2026,12,11))
 def test_recent_detail_failure_preserves_entire_last_good(self):
  with tempfile.TemporaryDirectory()as name:
   root=pathlib.Path(name);last=root/'utility-publications.json';last.write_text('{"updated_at":"2026-12-10T20:00:00Z","items":["last good"]}');before=last.read_bytes()
   current=dt.datetime.now(__import__('zoneinfo').ZoneInfo('Europe/Berlin')).strftime('%d.%m.%y')
   with patch.object(pipeline,'ROOT',root),patch.object(pipeline,'fetch',side_effect=[self.html(date=current,summary='Prüfung läuft.'),OSError('detail timeout')]):
    _,result=pipeline.refresh_one('utility-publications');self.assertFalse(result['ok']);self.assertTrue(result['retained']);self.assertIn('detail timeout',result['error']);self.assertEqual(last.read_bytes(),before)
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
