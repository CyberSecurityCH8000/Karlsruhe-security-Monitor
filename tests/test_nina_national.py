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
if __name__=='__main__':unittest.main()
