import json,sys,tempfile,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from kvv import collect,refresh,notice_metadata,confirmed_resolution,publication_time,detail_page,explicit_h2_lines,parse,validity_window,category,clean_title
from urllib.error import HTTPError
from unittest.mock import Mock
class KVVTests(unittest.TestCase):
 def test_single_original_detail_heading_replaces_generic_index_label(self):
  def fetch(url):
   if 'detailID'not in url:return ('<main>'+''.join('<a href="?detailID='+str(i)+'">Detail: Linien 736s, 739</a>'for i in range(3))+'</main>').encode()
   return '<main><h1>Verkehrsmeldungen</h1><h2>Linien 736s, 739</h2><h3>Wiernsheim: <b>Bürgersaal</b> aufgehoben<script>unsafe</script></h3><p>Vollständiger Originaltext: Ersatzhaltestelle Mühlstraße.</p></main>'.encode()
  d=collect(fetch)
  for x in d['items']:
   self.assertEqual(x['title'],'Wiernsheim: Bürgersaal aufgehoben');self.assertEqual(x['lines'],['736s','739']);self.assertIn('Mühlstraße',x['text']);self.assertEqual(x['positionType'],'none')
 def test_actual_unprefixed_line_heading_is_not_lost(self):
  def fetch(url):
   if 'detailID'not in url:return ('<main>'+''.join('<a href="?detailID='+str(i)+'">Detail: 736s, 739</a>'for i in range(3))+'</main>').encode()
   return '<main><h2>736s, <b>739</b></h2><h3>Wiernsheim: Mühlstraße verlegt</h3><p>Ersatzhalt Weiherstraße, keine Koordinaten geliefert.</p></main>'.encode()
  for x in collect(fetch)['items']:
   self.assertEqual(x['lines'],['736s','739']);self.assertEqual(x['lineProvenance'],'Betroffene Linien laut eindeutiger amtlicher H2-Liste');self.assertEqual(x['positionType'],'none')
 def test_h2_line_fallback_rejects_dates_prose_and_ambiguous_headings(self):
  for html in ['<h2>13.12.2026 bis 18.12.2026</h2>','<h2>13/12</h2>','<h2>2026, 2027</h2>','<h2>Linien 736s, 739 und Ersatzhalt</h2>','<h2>736s, 739</h2><h2>4, 31</h2>']:
   with self.subTest(html=html):self.assertEqual(explicit_h2_lines(parse(('<main>'+html+'</main>').encode())),[])
 def test_display_heading_does_not_change_affected_lines_from_index(self):
  def fetch(url):
   if 'detailID'not in url:return ('<main>'+''.join('<a href="?detailID='+str(i)+'">Linie 4: Haltestelle entfällt</a>'for i in range(3))+'</main>').encode()
   return b'<main><h3>Waldstadt: Linie 31 als Alternative</h3>Full original operator text, keine Geometrie.</main>'
  self.assertTrue(all(x['lines']==['4']for x in collect(fetch)['items']))
 def test_ambiguous_original_headings_keep_index_title(self):
  def fetch(url):
   if 'detailID'not in url:return ('<main>'+''.join('<a href="?detailID='+str(i)+'">Linie 4 Waldstadt</a>'for i in range(3))+'</main>').encode()
   return b'<main><h3>First original heading</h3><h3>Different original heading</h3>Complete operator notice for Linie 4.</main>'
  self.assertTrue(all(x['title']=='Linie 4 Waldstadt'for x in collect(fetch)['items']))
 def test_transient_detail_uses_fresh_retry_and_never_retries_denials(self):
  valid=b'<main>Linie 4 Waldstadt Zentrum: Haltestelle entfaellt. Alternative: Faecherbad. Vollstaendige offizielle Meldung.</main>'
  fetch=Mock(return_value=b'<main>Diese Meldung existiert nicht mehr</main>');fetch.fresh=Mock(return_value=valid)
  self.assertIn('Waldstadt',detail_page(fetch,'https://www.kvv.de/test')[1]);self.assertEqual(fetch.call_count,1);self.assertEqual(fetch.fresh.call_count,1)
  for code in [502,403,429]:
   fetch=Mock(side_effect=HTTPError('https://www.kvv.de/test',code,'fixture',None,None));fetch.fresh=Mock(return_value=valid)
   if code==502:self.assertIn('Waldstadt',detail_page(fetch,'https://www.kvv.de/test')[1]);self.assertEqual(fetch.fresh.call_count,1)
   else:
    with self.assertRaises(HTTPError):detail_page(fetch,'https://www.kvv.de/test')
    self.assertEqual(fetch.fresh.call_count,0)
 def test_permanent_detail_failure_is_bounded(self):
  for response in [b'<main>Diese Meldung existiert nicht mehr</main>',TimeoutError('fixture')]:
   fetch=Mock(**({'side_effect':response}if isinstance(response,Exception)else{'return_value':response}));fetch.fresh=fetch
   with self.assertRaises((ValueError,TimeoutError)):detail_page(fetch,'https://www.kvv.de/test')
   self.assertEqual(fetch.call_count,2)
 def test_production_cache_can_be_explicitly_refreshed(self):
  import ast,urllib.request
  source=ast.parse((Path(__file__).resolve().parents[1]/'scripts/update_public_reports.py').read_text())
  nodes=[n for n in source.body if isinstance(n,ast.FunctionDef)and n.name=='get']
  from fetch_retry import retry_transient
  scope={'FETCH_CACHE':{},'urllib':__import__('urllib'),'retry_transient':retry_transient};exec(compile(ast.Module(body=nodes,type_ignores=[]),'production-get','exec'),scope)
  responses=[]
  for raw in [b'old',b'fresh']:
   response=Mock();response.__enter__=Mock(return_value=response);response.__exit__=Mock(return_value=False);response.read.return_value=raw;responses.append(response)
  from unittest.mock import patch
  with patch.object(urllib.request,'urlopen',side_effect=responses)as request:
   get=scope['get'];self.assertEqual(get('https://www.kvv.de/test'),b'old');self.assertEqual(get('https://www.kvv.de/test'),b'old')
   self.assertEqual(get('https://www.kvv.de/test',refresh=True),b'fresh');self.assertEqual(get('https://www.kvv.de/test'),b'fresh');self.assertEqual(request.call_count,2)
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

 def test_explicit_line_groups_do_not_import_alternative_lines(self):
  cases=[('Detail : Linien: 2, 5, 17, NL2',['2','5','17','NL2']),('Linie 129, 131, 140',['129','131','140']),('Linie 731, 731s',['731','731s']),('Linie(n): S7, S8',['S7','S8']),('Linien SEV 14/14X/14N/15',['SEV 14','14X','14N','15']),('Linien S1/S11',['S1','S11'])]
  for title,wanted in cases:
   with self.subTest(title=title):self.assertEqual(notice_metadata(title,'Als Alternative verkehrt die Linie 6.')['lines'],wanted)
  self.assertEqual(notice_metadata('Stellwerkausfall','Linie(n): S4 Grund: Störung; Alternative Linie S5')['lines'],['S4'])
  self.assertEqual(notice_metadata('Hinweis','Zug 85573 entfällt um 12:17. Bauarbeiten bis 2027.')['lines'],[])
 def test_list_window_is_not_operating_period(self):
  text='Von 16.11.2026 07:27 Uhr bis 10.12.2026 03:59 Uhr Linie(n): S7, S8 Zeitraum: Nacht 09./10.12.2026, 22–04 Uhr Entfall Stadtbahn: Karlsruhe–Rastatt Grund: Bauarbeiten'
  d=notice_metadata('Linien S7/S8',text);self.assertEqual(d['listWindowText'],'Von 16.11.2026 07:27 Uhr bis 10.12.2026 03:59 Uhr');self.assertEqual(d['validityText'],'Nacht 09./10.12.2026, 22–04 Uhr');self.assertNotIn('16.11.',d['validityText'])
  d=notice_metadata('Linie 31','Vom 23.11.2026 bis 18.12.2026 Waldstadt Zentrum entfällt.');self.assertIn('keine gesicherte Betriebszeitgrenze',d['validityText']);self.assertIn('18.12.2026',d['listWindowText'])

 def test_archive_survives_repeated_refresh_and_deduplicates(self):
  old=collect(self.fetch)
  def reduced(url):
   if 'detailID'not in url:return ('<main>'+''.join('<a href="?detailID='+str(i)+'">Linie 4</a>'for i in [0,1,3])+'</main>').encode()
   return self.fetch(url)
  first=collect(reduced,old);self.assertEqual(len(first['archive']),2)
  second=collect(reduced,first);self.assertEqual(second['archive'],first['archive']);self.assertIn('keine Entwarnung',second['archive'][0]['archiveReason']);self.assertTrue(second['archive'][0]['archivedAt'])
  back=collect(self.fetch,second);again=collect(reduced,back);self.assertEqual(len(again['archive']),4);self.assertEqual(len({(x['id'],x['text'])for x in again['archive']}),4)
 def test_partial_failure_does_not_refresh_last_complete_success(self):
  with tempfile.TemporaryDirectory()as tmp:
   root=Path(tmp);self.assertTrue(refresh(self.fetch,root));prior=json.loads((root/'kvv-source-status.json').read_text())['lastSuccessfulAt']
   def partial(url):
    if 'detailID=0'in url:raise TimeoutError('temporary detail failure')
    return self.fetch(url)
   for _ in range(2):
    self.assertFalse(refresh(partial,root));state=json.loads((root/'kvv-source-status.json').read_text());self.assertTrue(state['partial']);self.assertEqual(state['lastSuccessfulAt'],prior);self.assertEqual(len(state['errors']),2)
   self.assertEqual(len(json.loads((root/'kvv-notices.json').read_text())['items']),6)

 def test_explicit_resolution_archived_even_while_indexed(self):
  def ended(url):
   if 'detailID'not in url:return ('<main>'+''.join('<a href="?detailID='+str(i)+'">Linie S51: Personenunfall behoben</a>'for i in range(3))+'</main>').encode()
   return '<main>Linie S51: Personenunfall behoben. Die Störung auf der Linie S51 im Bereich Bellheim ist beendet. Weitere Informationen im Original.</main>'.encode()
  d=collect(ended);self.assertEqual(d['items'],[]);self.assertEqual(d['sourceNoticeCount'],6);self.assertEqual(len(d['archive']),6)
  again=collect(ended,d);self.assertEqual(len(again['archive']),6);self.assertEqual(again['archive'][0]['archivedAt'],d['archive'][0]['archivedAt'])
  self.assertFalse(confirmed_resolution({'title':'Linie S51: Personenunfall nicht behoben','text':'Noch nicht beendet'}))

 def test_total_failure_after_partial_preserves_last_full_success(self):
  with tempfile.TemporaryDirectory()as tmp:
   root=Path(tmp);self.assertTrue(refresh(self.fetch,root));prior=json.loads((root/'kvv-source-status.json').read_text())['lastSuccessfulAt']
   def partial(url):
    if 'detailID=0'in url:raise TimeoutError('temporary detail failure')
    return self.fetch(url)
   self.assertFalse(refresh(partial,root));before=(root/'kvv-notices.json').read_bytes()
   for _ in range(2):
    self.assertFalse(refresh(lambda u:b'<main>unavailable</main>',root));self.assertEqual((root/'kvv-notices.json').read_bytes(),before)
    self.assertEqual(json.loads((root/'kvv-source-status.json').read_text())['lastSuccessfulAt'],prior)

 def test_archived_indexed_detail_failure_preserves_history_and_reports_partial(self):
  def ended(url):
   if 'detailID'not in url:return ('<main>'+''.join('<a href="?detailID='+str(i)+'">Linie S51: Personenunfall behoben</a>'for i in range(3))+'</main>').encode()
   return '<main>Linie S51: Personenunfall behoben. Die Störung auf der Linie S51 im Bereich Bellheim ist beendet. Weitere Informationen im Original.</main>'.encode()
  with tempfile.TemporaryDirectory()as tmp:
   root=Path(tmp);self.assertTrue(refresh(ended,root));before=json.loads((root/'kvv-notices.json').read_text());prior=json.loads((root/'kvv-source-status.json').read_text())['lastSuccessfulAt']
   def failure(url):
    if 'detailID=0'in url:raise TimeoutError('archived detail unavailable')
    return ended(url)
   self.assertFalse(refresh(failure,root));after=json.loads((root/'kvv-notices.json').read_text());state=json.loads((root/'kvv-source-status.json').read_text())
   self.assertEqual(after['items'],[]);self.assertEqual(after['archive'],before['archive']);self.assertEqual(len(after['detailErrors']),2)
   self.assertTrue(state['partial']);self.assertEqual(state['lastSuccessfulAt'],prior);self.assertEqual(len(state['errors']),2)
   self.assertTrue(refresh(ended,root));self.assertEqual(json.loads((root/'kvv-source-status.json').read_text())['errors'],[])

 def test_missing_last_full_success_remains_unknown_on_total_failure(self):
  with tempfile.TemporaryDirectory()as tmp:
   root=Path(tmp);(root/'kvv-notices.json').write_text(json.dumps({'retrievedAt':'2026-01-01T00:00:00Z','items':[]}))
   self.assertFalse(refresh(lambda u:b'<main>unavailable</main>',root));self.assertIsNone(json.loads((root/'kvv-source-status.json').read_text())['lastSuccessfulAt'])

 def test_fire_service_resolution_preserves_residual_disruption_text(self):
  def resolved(url):
   if 'detailID'not in url:return ('<main>'+''.join('<a href="?detailID='+str(i)+'">Linien 2, 3, 4 und 5: Feuerwehreinsatz behoben</a>'for i in range(3))+'</main>').encode()
   return '<main>Die Störung auf den Linien 2, 3, 4 und 5 im Bereich Europaplatz ist beendet. Es kann zu Verspätungen und Fahrtausfällen kommen.</main>'.encode()
  d=collect(resolved);self.assertEqual(d['items'],[]);self.assertEqual(len(d['archive']),6)
  for x in d['archive']:
   self.assertEqual(x['lines'],['2','3','4','5']);self.assertIn('Verspätungen und Fahrtausfällen',x['text']);self.assertIsNone(x['sourceTime'])
  self.assertFalse(confirmed_resolution({'title':'Feuerwehreinsatz nicht behoben','text':'Die Störung ist beendet.'}))

 def test_notarzt_resolution_preserves_residual_effects(self):
  title='Linien 3, 9, S2, S5 und S51: DRK/Notarzteinsatz behoben'
  body='Die Störung auf den Linien 3, 9, S2, S5 und S51 im Bereich Karlsruhe Entenfang ist beendet. Es kann zu Verspätungen und Fahrtausfällen kommen.'
  self.assertTrue(confirmed_resolution({'title':title,'text':body}))
  self.assertFalse(confirmed_resolution({'title':title.replace('behoben','nicht behoben'),'text':body}))
  self.assertFalse(confirmed_resolution({'title':title,'text':'Der Einsatz läuft weiterhin.'}))
  def resolved(url):
   if 'detailID'not in url:return ('<main>'+''.join('<a href="?detailID='+str(i)+'">'+title+'</a>'for i in range(3))+'</main>').encode()
   return ('<main>'+body+'</main>').encode()
  d=collect(resolved);self.assertEqual(d['items'],[]);self.assertEqual(len(d['archive']),6)
  for x in d['archive']:
   self.assertEqual(x['lines'],['3','9','S2','S5','S51']);self.assertIn('Verspätungen und Fahrtausfällen',x['text']);self.assertIsNone(x['sourceTime'])

 def test_publication_clock_is_explicit_not_validity_or_ambiguous_time(self):
  self.assertEqual(publication_time('Verkehrsmeldungen 10.12.2026, 16:28 Uhr Linie S2: Verkehrsunfall'),'2026-12-10T16:28:00+01:00')
  self.assertEqual(publication_time('10.07.2026, 16:28 Uhr Linie S2'),'2026-07-10T16:28:00+02:00')
  for text in ['Von 10.12.2026 16:28 Uhr bis 10.12.2026 23:59 Uhr','Vom 13.12.2026 bis 28.02.2027','25.10.2026, 02:30 Uhr','29.03.2026, 02:30 Uhr','31.02.2026, 16:28 Uhr']:
   with self.subTest(text=text):self.assertIsNone(publication_time(text))

 def test_validity_window_only_from_explicit_dated_zeitraum(self):
  self.assertEqual(validity_window('Nacht 11.01./12.01.2027 (21:50 Uhr bis 04:50 Uhr)'),('2027-01-11T21:50:00+01:00','2027-01-12T04:50:00+01:00'))
  self.assertEqual(validity_window('Nächte 11/12.01.2027 (jeweils 22:00 Uhr bis 05:00 Uhr)')[0],'2027-01-11T22:00:00+01:00')
  for text in ['Nächte 13./14.01. (22:00 Uhr bis 05:00 Uhr)','Nacht 09./10.12.2026, 22–04 Uhr','Montag 11.05. bis vsl. Sommerferien 2027','Betriebszeitraum im vollständigen Originaltext']:
   with self.subTest(text=text):self.assertEqual(validity_window(text),(None,None))
  meta=notice_metadata('Linie S4','Zeitraum: Nacht 11.01./12.01.2027 (21:50 Uhr bis 04:50 Uhr) Grund: Bauarbeiten')
  self.assertEqual(meta['validityStart'],'2027-01-11T21:50:00+01:00');self.assertIn('Zeitraum-Angabe',meta['validityBasis'])
 def test_category_and_detail_prefix(self):
  self.assertEqual(clean_title('Detail : Linie S4: Störung'),'Linie S4: Störung')
  cases={'Karlsruhe: Bauarbeiten zwischen Weinbrennerplatz und Mathystraße':'Baustelle','Stadtgebiet Karlsruhe: S12 Umleitung aufgrund von Baumaßnahmen':'Baustelle','Linie S5: Stellwerkstörung':'Störung','Ettlingen: Regelung bei Einsatz von Zugverbänden':'Sonstige Meldung','Karlsruhe: Messe-Express verkehrt zur Messe':'Veranstaltung','Daxlanden: Ersatzverkehr mit Bussen':'Fahrplanänderung'}
  for title,wanted in cases.items():
   with self.subTest(title=title):self.assertEqual(category(title),wanted)
