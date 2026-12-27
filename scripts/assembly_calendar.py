"""One explicitly reviewed public calendar, separate from official Berlin data.
Only factual fields are retained. DTSTAMP is response generation, not publication.
"""
import datetime as dt
import hashlib
import re
from zoneinfo import ZoneInfo
SOURCE='https://keepkarlsruheboring.org/api/event/detail/fur-ein-afd-verbotsverfahren-5.ics'
PAGE='https://keepkarlsruheboring.org/event/fur-ein-afd-verbotsverfahren-5'
UTC=dt.timezone.utc

def instant(s):
 if not isinstance(s,str) or not re.search(r'(Z|[+-]\d\d:\d\d)$',s):raise ValueError('calendar clock lacks offset')
 return dt.datetime.fromisoformat(s.replace('Z','+00:00'))

def parse(raw):
 if not isinstance(raw,bytes) or not 0<len(raw)<=65536:raise ValueError('calendar size')
 text=raw.decode('utf-8-sig');text=re.sub(r'\r?\n[ \t]','',text)
 lines=text.splitlines()
 if lines[0]!='BEGIN:VCALENDAR' or lines[-1]!='END:VCALENDAR' or lines.count('BEGIN:VEVENT')!=1 or lines.count('END:VEVENT')!=1:raise ValueError('calendar envelope')
 fields={};active=False;alarm=False
 for line in lines:
  if line=='BEGIN:VEVENT':active=True;continue
  if line=='END:VEVENT':active=False;continue
  if line=='BEGIN:VALARM':alarm=True;continue
  if line=='END:VALARM':alarm=False;continue
  if not active or alarm:continue
  key,sep,value=line.partition(':')
  if key in ['UID','SUMMARY','DTSTART','DTEND','DTSTAMP','URL','LOCATION','STATUS','DESCRIPTION']:
   if not sep or key in fields:raise ValueError('duplicate calendar field')
   fields[key]=value
  elif key.startswith(('DTSTART;','DTEND;')) or key in ['RRULE','RDATE','EXDATE']:raise ValueError('unsupported calendar recurrence/timezone')
 for key in ['UID','SUMMARY','DTSTART','DTEND','DTSTAMP','URL','LOCATION','STATUS']:
  if not fields.get(key):raise ValueError('incomplete calendar')
 if fields['URL']!=PAGE or not re.fullmatch(r'[0-9]+@keepkarlsruheboring.org',fields['UID']) or fields['STATUS'] not in ['CONFIRMED','TENTATIVE','CANCELLED']:raise ValueError('calendar identity/status')
 def date(key):
  if not re.fullmatch(r'\d{8}T\d{6}Z',fields[key]):raise ValueError('calendar UTC time')
  return dt.datetime.strptime(fields[key],'%Y%m%dT%H%M%SZ').replace(tzinfo=UTC)
 start,end,generated=date('DTSTART'),date('DTEND'),date('DTSTAMP')
 if end<=start or end-start>dt.timedelta(days=1):raise ValueError('calendar end')
 def unescape(s):return re.sub(r'\\([nN,;\\])',lambda m:' ' if m[1].lower()=='n' else m[1],s).strip()
 title,location=unescape(fields['SUMMARY']),unescape(fields['LOCATION'])
 if len(title)>500 or len(location)>1000 or 'Karlsruhe' not in location or 'Bundesverfassungsgericht' not in location:raise ValueError('calendar title/location')
 durations=re.findall(r'für\s+(\d{1,3})\s*(?:\\n|\s)*Minuten',fields.get('DESCRIPTION',''),re.I)
 conflict=any(int(n)*60!=(end-start).total_seconds() for n in durations)
 return dict(id='calendar-'+hashlib.sha256((fields['UID']+'|'+start.isoformat()).encode()).hexdigest()[:24],title=title,city='Karlsruhe',state='Baden-Württemberg',date=start.astimezone(ZoneInfo('Europe/Berlin')).strftime('%d.%m.%Y'),start=start.isoformat(),endsAt=end.isoformat(),location=location,routeText='',sourceTime=None,lat=None,lon=None,url=PAGE,sourceType='public-calendar',providerStatus=fields['STATUS'],endConflict=conflict,responseGeneratedAt=generated.isoformat(),classification='Öffentliche Kalenderankündigung, keine amtliche Bestätigung oder Gefahrenbewertung')

def valid(saved,now):
 try:
  at=instant(saved['retrievedAt']);events=saved['events']
  if saved['source']!=SOURCE or at>now+dt.timedelta(minutes=1) or not isinstance(events,list) or len(events)!=1:return False
  e=events[0]
  return e['sourceType']=='public-calendar' and e['url']==PAGE and re.fullmatch('calendar-[a-f0-9]{24}',e['id']) and e['city']=='Karlsruhe' and e['state']=='Baden-Württemberg' and all(isinstance(e[k],str) and 0<len(e[k])<=1000 for k in ['title','location','date']) and e['providerStatus'] in ['CONFIRMED','TENTATIVE','CANCELLED'] and type(e['endConflict']) is bool and e['lat'] is None and e['lon'] is None and e['sourceTime'] is None and instant(e['start'])<instant(e['endsAt']) and instant(e['responseGeneratedAt'])<=at+dt.timedelta(minutes=5)
 except (KeyError,TypeError,ValueError):return False

def collect(fetch,previous=None,clock=None):
 clock=clock or (lambda:dt.datetime.now(UTC));now=clock()
 prior=previous if isinstance(previous,dict) and valid(previous,now) else None
 if prior and prior.get('ok') is True and now-instant(prior['retrievedAt'])<dt.timedelta(hours=1):return prior
 try:
  event=parse(fetch(SOURCE));retrieved=clock()
  if instant(event['responseGeneratedAt'])>retrieved+dt.timedelta(minutes=5):raise ValueError('future response-generation time')
  return dict(ok=True,source=SOURCE,checkedAt=retrieved.isoformat(),retrievedAt=retrieved.isoformat(),sourceTime=None,events=[event],scope='Ein geprüfter öffentlicher Karlsruher Einzelkalender; keine vollständige Stadt-/Bundesabdeckung. TTL eine Stunde. DTSTAMP ist keine Veröffentlichungszeit.')
 except Exception as exc:
  return dict(ok=False,source=SOURCE,checkedAt=clock().isoformat(),retrievedAt=prior['retrievedAt'] if prior else None,sourceTime=None,events=prior['events'] if prior else [],scope='Karlsruher Einzelkalender gestört; letzter geprüfter Stand bleibt Archiv.',error=type(exc).__name__+': '+str(exc)[:160])
