"""Validate a GTFS service day and an existing public VVS snapshot."""
import datetime as dt
from zoneinfo import ZoneInfo

WEEKDAYS = ('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday')

def active_services(rows, names, date):
    day = date.strftime('%Y%m%d')
    weekday = WEEKDAYS[date.weekday()]
    active = set()
    if 'calendar.txt' in names:
        for r in rows('calendar.txt'):
            if r['start_date'] <= day <= r['end_date'] and r[weekday] == '1':
                active.add(r['service_id'])
    if 'calendar_dates.txt' in names:
        for r in rows('calendar_dates.txt'):
            if r['date'] != day:
                continue
            if r['exception_type'] == '1':
                active.add(r['service_id'])
            elif r['exception_type'] == '2':
                active.discard(r['service_id'])
            else:
                raise ValueError('invalid GTFS service exception')
    return active

def validate_snapshot(data, now=None):
    now = now or dt.datetime.now(dt.timezone.utc)
    today = now.astimezone(ZoneInfo('Europe/Berlin')).strftime('%Y%m%d')
    if data.get('source') != 'VVS' or not all(data.get(k) for k in ('routes','stops','features')):
        raise ValueError('incomplete VVS snapshot')
    if data.get('checked_service_date') != today:
        raise ValueError('VVS service day not checked today')
    for k in ('active_service_count','active_trip_count'):
        if type(data.get(k)) is not int or data[k] <= 0:
            raise ValueError('no confirmed active VVS trips')
    retrieved = dt.datetime.fromisoformat(data['retrieved_at'].replace('Z','+00:00'))
    age = (now - retrieved).total_seconds()
    if not 0 <= age < 23*3600:
        raise ValueError('VVS snapshot age invalid')
    return data

if __name__ == '__main__':
    import json, sys
    with open(sys.argv[1], encoding='utf-8') as f:
        data = validate_snapshot(json.load(f))
    print('VVS service date:', data['checked_service_date'], 'active services:', data['active_service_count'], 'active trips:', data['active_trip_count'])
