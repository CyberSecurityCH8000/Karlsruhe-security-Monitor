"""Official GDACS GeoRSS: exact published points and source time windows."""
import datetime as dt, math
from email.utils import parsedate_to_datetime
from urllib.parse import urlsplit, urlunsplit
from xml.etree import ElementTree as ET
NS={'g':'http://www.gdacs.org','geo':'http://www.w3.org/2003/01/geo/wgs84_pos#'}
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
