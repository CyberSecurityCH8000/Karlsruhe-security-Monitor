"""Official GDACS GeoRSS: exact published points and source time windows."""
import datetime as dt, math
from email.utils import parsedate_to_datetime
from urllib.parse import urlsplit, urlunsplit
from xml.etree import ElementTree as ET
NS={'g':'http://www.gdacs.org','geo':'http://www.w3.org/2003/01/geo/wgs84_pos#'}
TIMEOUT_FALLBACK='https://www.gdacs.org/xml/rss_7d.xml'
def timestamp(value):
 if not value:return None
 try:
  d=parsedate_to_datetime(value)
  return d.astimezone(dt.timezone.utc).isoformat() if d.tzinfo else None
 except (ValueError,TypeError,OverflowError):return None

def parse(raw):
 root=ET.fromstring(raw);channel=root.find('channel')
 if channel is None:raise ValueError('Missing GDACS RSS channel')
 source=timestamp(channel.findtext('pubDate') or channel.findtext('lastBuildDate'))
 if not source or not -300 <= (dt.datetime.now(dt.timezone.utc)-dt.datetime.fromisoformat(source)).total_seconds() <= 7200:
  raise ValueError('GDACS RSS feed timestamp missing or stale')
 rows={}
 for item in channel.findall('item'):
  get=lambda k:item.findtext('g:'+k,namespaces=NS)
  typ=get('eventtype');event=get('eventid');title=(item.findtext('title') or '').strip()
  if typ not in {'EQ','TC','FL','VO','DR','WF'} or not event or not title:continue
  try:lat=float(item.findtext('geo:Point/geo:lat',namespaces=NS));lon=float(item.findtext('geo:Point/geo:long',namespaces=NS))
  except (TypeError,ValueError):continue
  if not all(map(math.isfinite,(lat,lon))) or not(-90<=lat<=90 and -180<=lon<=180):continue
  url=urlsplit(item.findtext('link') or '')
  if url.scheme not in {'http','https'} or url.hostname not in {'www.gdacs.org','gdacs.org'} or url.username or url.password:continue
  link=urlunsplit(('https',url.netloc,url.path,url.query,''))
  row=dict(id=typ+event,type=typ,title=title,level=get('alertlevel') or 'unknown',lat=lat,lon=lon,url=link,sourceTime=timestamp(get('datemodified') or item.findtext('pubDate')),startsAt=timestamp(get('fromdate')),endsAt=timestamp(get('todate')),sourceIsCurrent=get('iscurrent'),sourceDescription=item.findtext('description'),episodeId=get('episodeid'))
  # Multiple episodes of one event remain one marker; newest source update wins.
  old=rows.get(row['id'])
  if old is None or (row['sourceTime'] or '')>(old['sourceTime'] or ''):rows[row['id']]=row
 if not rows:raise ValueError('No valid GDACS RSS event points')
 return dict(events=list(rows.values())[:500],sourceTime=source,scope='GDACS öffentliches GeoRSS; veröffentlichte Ereignisse mit individuellen Zeitfenstern, keine lückenlose Gefahrenabdeckung',license=channel.findtext('copyright'),attribution='GDACS / European Commission JRC / United Nations',licenseNote='RSS channel: public domain; einzelne Ressourcen nennen European Union CC BY 4.0, verlinkte Originale beachten',documentation='https://www.gdacs.org/feed_reference.aspx')

def timeout_fallback(raw, previous=None):
 """The documented weekly feed has a distinct scope; never silently truncate it."""
 if len(raw)>16_000_000 or b'<!DOCTYPE' in raw.upper() or b'<!ENTITY' in raw.upper():
  raise ValueError('Unsafe or oversized GDACS weekly feed')
 root=ET.fromstring(raw);items=root.findall('./channel/item')
 if not 0<len(items)<=500:
  raise ValueError('Incomplete or oversized GDACS weekly collection')
 data=parse(raw)
 identities=set()
 for item in items:
  typ=item.findtext('g:eventtype',namespaces=NS);event=item.findtext('g:eventid',namespaces=NS)
  if typ not in {'EQ','TC','FL','VO','DR','WF'} or not event:
   raise ValueError('Invalid GDACS weekly event identity')
  identities.add(typ+event)
 if identities!={row['id'] for row in data['events']}:
  raise ValueError('GDACS weekly collection has unusable or omitted points')
 if isinstance(previous,dict) and previous.get('sourceTime'):
  old=dt.datetime.fromisoformat(previous['sourceTime'].replace('Z','+00:00'))
  new=dt.datetime.fromisoformat(data['sourceTime'])
  if old.tzinfo is None or new<old:
   raise ValueError('GDACS weekly source time would move backwards')
 data['scope']='GDACS amtlicher Sieben-Tage-GeoRSS-Ersatz bei Transport-Timeout; individuelle Ereigniszeitfenster beachten, keine lückenlose Gefahrenabdeckung'
 return data

