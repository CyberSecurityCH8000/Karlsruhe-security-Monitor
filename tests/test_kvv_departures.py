import datetime as dt,importlib.util,pathlib,sys,tempfile,unittest
from unittest.mock import patch
ROOT=pathlib.Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
import kvv_departures as k,refresh_public_data as refresh
FIX=ROOT/'tests/fixtures/kvv-board-excerpt.html'
NOW=dt.datetime.fromisoformat('2026-12-04T16:02:30+01:00')
class Departures(unittest.TestCase):
 def raw(self):return FIX.read_bytes()
 def test_actual_excerpt(self):
  d=k.parse(self.raw(),NOW);self.assertEqual(len(d['items']),3);self.assertEqual(d['items'][0]['status'],'cancelled');self.assertEqual(d['items'][1]['delayMinutes'],1);self.assertFalse(d['gps']);self.assertEqual(d['items'][2]['status'],'scheduled-only');self.assertIsNone(d['items'][2]['expectedAt']);self.assertEqual(d['items'][0]['direction'],'Waldstadt')
 def test_mode_label_does_not_merge_with_line(self):
  raw=self.raw().decode().replace('Straßenbahn4','<span class="std3_sr-only">Anrufsammeltaxi</span>ALT31').replace('Straßenbahn 4','<span class="std3_sr-only">Anrufsammeltaxi</span>ALT31').encode()
  self.assertEqual(k.parse(raw,NOW)['items'][0]['line'],'ALT31')
 def test_actual_runner_zero_minute_encoding(self):
  # Observed in runner145224689479: raw2026120419.00.00, displayed19:00.
  raw=self.raw().replace(b'2026120416.0017.00',b'2026120419.00.00').replace(b'16:17',b'19:00')
  # Keep the fixture departure close enough for the bounded delay guard.
  raw=raw.replace(b'>16:16<',b'>18:56<')
  d=k.parse(raw,NOW);i=next(i for i in d['items'] if i['status']=='prediction');self.assertEqual(i['expectedAt'],'2026-12-04T19:00:00+01:00');self.assertEqual(i['delayMinutes'],4)
 def test_actual_midnight_hour_omission(self):
  for raw_time,display in [('20261205.005.00','00:05'),('20261205.00.00','00:00'),('202612050.005.00','00:05')]:
   raw=self.raw().replace(b'2026120416.0017.00',raw_time.encode()).replace(b'16:17',display.encode()).replace(b'>16:16<',b'>23:56<')
   item=next(i for i in k.parse(raw,NOW)['items'] if i['status']=='prediction')
   self.assertEqual(item['expectedAt'],'2026-12-05T'+display+':00+01:00')
  raw=self.raw().replace(b'2026120416.0017.00',b'20261205.005.00')
  with self.assertRaises(ValueError):k.parse(raw,NOW)
 def test_reject_conflicting_encoded_prediction(self):
  with self.assertRaises(ValueError):k.parse(self.raw().replace(b'2026120416.0017.00',b'2026120418.0017.00'),NOW)
 def test_reject_stale_future_and_dst(self):
  for now in [NOW+dt.timedelta(minutes=4),NOW-dt.timedelta(minutes=2)]:
   with self.assertRaises(ValueError):k.parse(self.raw(),now)
  for t in ['2026-10-25T02:30:00','2026-03-29T02:30:00']:
   with self.assertRaises(ValueError):k.local(t)
 def test_reject_malformed(self):
  raw=self.raw()
  cases=[raw.replace(b'data-server-now=',b'data-x='),raw.replace(b'data-stop="7000408"',b'data-stop="7000407"'),raw.replace(b'NaNNaN',b'2026120416.006.00'),raw.replace(b'std3_cancelled',b'not_cancelled'),raw.replace(b'2026120416.0017.00',b'NaNNaN'),raw.replace(b'16:17',b'99:99'),raw.replace(b'std3_departure-line',b'other')]
  for x in cases:
   with self.subTest(case=x[:30]),self.assertRaises(ValueError):k.parse(x,NOW)
 def test_duplicate_identity(self):
  raw=self.raw();start=raw.index(b'<div data-stop=');end=raw.index(b'<!--ENDROW-->')
  with self.assertRaises(ValueError):k.parse(raw+raw[start:end],NOW)
 def test_failure_retains_last_file(self):
  with tempfile.TemporaryDirectory() as t:
   root=pathlib.Path(t);p=root/'kvv-departures.json';p.write_text('{"updated_at":"2026-12-04T15:00:00Z"}');before=p.read_bytes()
   with patch.object(refresh,'ROOT',root),patch.object(refresh,'fetch',return_value=b'<html>blocked</html>'):
    _,status=refresh.refresh_one('kvv-departures')
   self.assertFalse(status['ok']);self.assertTrue(status['retained']);self.assertEqual(before,p.read_bytes())
if __name__=='__main__':unittest.main()
