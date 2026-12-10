import datetime as dt
import pathlib
import sys
import unittest

sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'scripts'))
from gtfs_service_date import active_services, validate_snapshot, WEEKDAYS

DAY=dt.date(2026,12,10)  # Thursday

def calendar(id, **days):
    return dict(service_id=id,start_date='20261201',end_date='20261231',**{k:str(days.get(k,0)) for k in WEEKDAYS})

class ServiceDateTests(unittest.TestCase):
    def services(self, regular, exceptions):
        tables={'calendar.txt':regular,'calendar_dates.txt':exceptions}
        return active_services(lambda name:iter(tables[name]),tables,DAY)

    def test_date_range_does_not_make_sunday_service_active_thursday(self):
        self.assertEqual(self.services([calendar('sun',sunday=1),calendar('thu',thursday=1)],[]),{'thu'})

    def test_removed_regular_service_and_added_special_service(self):
        self.assertEqual(self.services([calendar('thu',thursday=1)],[dict(service_id='thu',date='20261210',exception_type='2'),dict(service_id='special',date='20261210',exception_type='1')]),{'special'})

    def test_exception_only_feed_and_other_date(self):
        tables={'calendar_dates.txt':[dict(service_id='special',date='20261210',exception_type='1'),dict(service_id='tomorrow',date='20261211',exception_type='1')]}
        self.assertEqual(active_services(lambda n:iter(tables[n]),tables,DAY),{'special'})

    def snapshot(self):
        return dict(source='VVS',routes=[1],stops=[1],features=[1],checked_service_date='20261210',active_service_count=1,active_trip_count=20,retrieved_at='2026-12-10T09:00:00+00:00')

    def test_previous_day_rejected_even_when_download_less_than_23_hours_old(self):
        d=self.snapshot();d.update(checked_service_date='20261209',retrieved_at='2026-12-09T22:35:25+00:00')
        with self.assertRaisesRegex(ValueError,'not checked today'):validate_snapshot(d,dt.datetime(2026,12,10,10,tzinfo=dt.timezone.utc))

    def test_berlin_midnight_uses_next_service_day(self):
        d=self.snapshot();d['retrieved_at']='2026-12-10T22:58:00+00:00'
        with self.assertRaisesRegex(ValueError,'not checked today'):validate_snapshot(d,dt.datetime(2026,12,10,23,1,tzinfo=dt.timezone.utc))

    def test_active_trips_required_and_clock_not_renewed(self):
        now=dt.datetime(2026,12,10,10,tzinfo=dt.timezone.utc);d=self.snapshot()
        self.assertIs(validate_snapshot(d,now),d)
        self.assertEqual(d['retrieved_at'],'2026-12-10T09:00:00+00:00')
        for value in (0,-1,True,None):
            broken=dict(d,active_trip_count=value)
            with self.assertRaises(ValueError):validate_snapshot(broken,now)

    def test_future_and_23_hour_old_clocks_rejected(self):
        now=dt.datetime(2026,12,10,10,tzinfo=dt.timezone.utc)
        for stamp in ('2026-12-10T10:01:00+00:00','2026-12-09T11:00:00+00:00'):
            with self.assertRaises(ValueError):validate_snapshot(dict(self.snapshot(),retrieved_at=stamp),now)

if __name__=='__main__':unittest.main()
