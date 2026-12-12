import json,pathlib,sys,unittest
sys.path.insert(0,str(pathlib.Path(__file__).parents[1]/'scripts'))
import nina_national as n
class NinaNational(unittest.TestCase):
 def detail(self,status='Actual'):
  return {'identifier':'mow.test-1','scope':'Public','status':status,'sent':'2026-12-03T06:00:00Z','msgType':'Alert','info':[{'language':'de','headline':'Original','description':'Text<br/>mehr','area':[{'areaDesc':'Amtliches Gebiet'}]}]}
 def fetch(self,url):
  if 'mapData' in url:return json.dumps([{'id':'mow.test-1'}]if '/mowas/'in url else[]).encode()
  if url.endswith('.geojson'):return json.dumps({'type':'FeatureCollection','features':[{'geometry':{'type':'Polygon','coordinates':[[[8,49],[9,49],[9,50],[8,49]]]}}]}).encode()
  return json.dumps(self.detail()).encode()
 def test_actual_channels_exact_polygon_and_source_time(self):
  d=n.collect(self.fetch);self.assertEqual(len(d['items']),1);x=d['items'][0];self.assertEqual(x['channels'],['mowas']);self.assertEqual(x['sourceTime'],'2026-12-03T06:00:00Z');self.assertEqual(x['geometry']['features'][0]['geometry']['coordinates'][0][0],[8,49]);self.assertEqual(x['description'],'Text mehr');self.assertIsNone(d['sourceTime'])
 def test_test_message_not_a_warning_and_bad_geometry_rejected(self):
  self.assertIsNone(n.detail(self.detail('Test'),'mow.test-1'))
  with self.assertRaises(ValueError):n.geometry({'type':'FeatureCollection','features':[{'geometry':{'type':'Point','coordinates':[999,49]}}]})
 def test_detail_failure_keeps_original_age_and_missing_is_not_all_clear(self):
  old=n.collect(self.fetch)
  def broken(url):
   if 'mapData' in url:return self.fetch(url)
   raise OSError('detail temporarily unavailable')
  current=n.collect(broken,old);self.assertEqual(current['items'][0]['retrievedAt'],old['items'][0]['retrievedAt']);self.assertTrue(current['items'][0]['retained'])
  removed=n.collect(lambda u:b'[]',old);self.assertEqual(removed['items'],[]);self.assertIn('keine technische Entwarnung',removed['archive'][0]['archiveReason'])
 def test_invalid_index_and_timezone_rejected(self):
  with self.assertRaises(ValueError):n.index(b'{}')
  d=self.detail();d['sent']='2026-12-03T06:00:00'
  with self.assertRaises(ValueError):n.detail(d,'mow.test-1')
 def test_german_regional_language_and_original_clocks(self):
  d=self.detail();d['info'][0]['language']='de-DE'
  row=n.detail(d,'mow.test-1');self.assertEqual(row['sourceTime'],d['sent'])
  d['info'][0]['language']='en'
  with self.assertRaises(ValueError):n.detail(d,'mow.test-1')
 def lhp_fetch(self,url,cancel=False):
  if 'mapData' in url:return json.dumps([{'id':'lhp.LHP.BY.test_478'}]if '/lhp/'in url or '/mowas/'in url else[]).encode()
  if url.endswith('.geojson'):return self.fetch(url)
  d=self.detail();d['identifier']='lhp.LHP.BY.test_478';d['info'][0]['language']='de-DE';d['info'][0]['headline']='Hochwasserwarnung';d['msgType']='Cancel' if cancel else 'Alert'
  return json.dumps(d).encode()
 def test_lhp_deduplicated_with_exact_geometry(self):
  d=n.collect(self.lhp_fetch);self.assertEqual(len(d['items']),1);row=d['items'][0]
  self.assertEqual(row['channels'],['mowas','lhp']);self.assertEqual(row['geometry']['features'][0]['geometry']['coordinates'][0][0],[8,49])
  self.assertEqual(d['channels']['lhp']['count'],1);self.assertIn('/lhp/mapData.json',d['channels']['lhp']['url']);self.assertIn('BBK',d['scope'])
 def test_lhp_cancel_is_archived(self):
  d=n.collect(lambda u:self.lhp_fetch(u,cancel=True));self.assertEqual(d['items'],[]);self.assertEqual(d['archive'][0]['archiveReason'],'CAP-Cancel')
 def test_lhp_index_failure_does_not_confirm_partial_success(self):
  previous=n.collect(self.lhp_fetch);saved=json.dumps(previous,sort_keys=True)
  def broken(url):
   if '/lhp/' in url:raise OSError('LHP unavailable')
   return self.lhp_fetch(url)
  with self.assertRaises(OSError):n.collect(broken,previous)
  self.assertEqual(json.dumps(previous,sort_keys=True),saved)
if __name__=='__main__':unittest.main()
