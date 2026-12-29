"""Validated official snapshots. Source failures preserve the last successful file."""
import concurrent.futures, datetime as dt, json, math, pathlib, sys, urllib.request, urllib.error
from xml.etree import ElementTree as ET
ROOT = pathlib.Path(__file__).resolve().parents[1]
URLS = {
 'kvv-departures': ('kvv-departures.json', __import__('kvv_departures').SOURCE),
 'utility-publications': ('utility-publications.json', 'https://www.netzservice-swka.de/netze/fuer-verbraucher/stoerungsmeldung.php'),
 'cert-bund': ('cert-bund.json', 'https://wid.cert-bund.de/content/public/securityAdvisory/rss'),
 'pegel-maxau': ('pegel-maxau.json', 'https://pegelonline.wsv.de/webservices/rest-api/v2/stations/MAXAU/W/currentmeasurement.json'),
 'nina-national': ('nina-national.json', 'https://warnung.bund.de/api31/mowas/mapData.json'),
 'nina': ('warnings.json', 'https://warnung.bund.de/api31/dashboard/082120000000.json'),
 'dwd': ('germany.json', 'https://www.dwd.de/DWD/warnungen/warnapp/json/warnings.json'),
 'gdacs': ('global-disasters.json', 'https://www.gdacs.org/xml/rss.xml'),
 'travel': ('travel-updates.json', 'https://www.auswaertiges-amt.de/static/includes/rss/Reisehinweise-RSS-Feed.xml'),
 'demonstrations': ('demonstrations.json', 'https://www.berlin.de/polizei/service/versammlungsbehoerde/versammlungen-aufzuege/index.php/index/all.json?q='),
 'cyber': ('cyber-warnings.json', 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json'),
}
def now(): return dt.datetime.now(dt.timezone.utc).isoformat()
class SourceVerificationRequired(RuntimeError):
 """The official source returned an access challenge, not usable feed data."""
def fetch(url):
 from additional_sources import CERT_FEEDS
 cert_source=url in {u for _,u,_ in CERT_FEEDS}
 dwd_source=url==URLS['dwd'][1]
 attempts=2 if url==URLS['gdacs'][1] or dwd_source or cert_source else 1
 for attempt in range(attempts):
  try:
   req=urllib.request.Request(url,headers={'User-Agent':'KarlsruheSecurityMonitor/1.1 (+public-information-dashboard)','Cache-Control':'no-cache'})
   with urllib.request.urlopen(req,timeout=35) as res:
    raw=res.read(16_000_001)
    if len(raw)>16_000_000: raise ValueError('Response exceeds limit')
    return raw
  except urllib.error.HTTPError as exc:
   if url==URLS['travel'][1] and exc.code==400:
    # Inspect only a bounded error prefix; never execute or solve the challenge.
    if b'Enodia Verification' in exc.read(4096):
     raise SourceVerificationRequired('Official travel feed returned an Enodia verification challenge (HTTP 400); automatic access is unverified') from exc
   raise
  except (TimeoutError,ConnectionResetError,urllib.error.URLError) as exc:
   timeout=isinstance(exc,TimeoutError) or isinstance(getattr(exc,'reason',None),TimeoutError)
   reset=isinstance(exc,ConnectionResetError) or isinstance(getattr(exc,'reason',None),ConnectionResetError)
   transient=timeout or (cert_source and reset)
   if attempt+1>=attempts or not transient: raise
   print(('CERT/BSI official RSS transport failed' if cert_source else 'DWD official JSON timed out' if dwd_source else 'GDACS official RSS timed out')+'; retrying the same source once')

def atomic(name, data):
 p=ROOT/name; tmp=p.with_suffix(p.suffix+'.tmp')
 tmp.write_text(json.dumps(data,ensure_ascii=False,indent=2,allow_nan=False)+'\n',encoding='utf-8');tmp.replace(p)

def parse(kind, raw):
 if kind=='kvv-departures':
  from kvv_departures import parse as parse_departures
  return parse_departures(raw)
 if kind=='utility-publications':
  from utility_publications import parse as parse_utility
  return parse_utility(raw)
 if kind in ('cert-bund','pegel-maxau'):
  from additional_sources import cert,water
  return (cert if kind=='cert-bund' else water)(raw)
 source_time=None
 if kind=='gdacs' and raw.decode('utf-8-sig').lstrip().startswith('<'):
  from gdacs_rss import parse as parse_gdacs
  return parse_gdacs(raw)
 if kind=='demonstrations':
  from demonstrations import parse as parse_demonstrations
  from html import escape
  # The documented Berlin Open Data API is the primary machine-readable source.
  # Reuse the existing validated date/scope parser; reject incomplete API responses.
  if raw.decode('utf-8-sig').lstrip().startswith('{'):
   payload=json.loads(raw)
   messages=payload.get('messages')
   meta=payload.get('results')
   rows=payload.get('index')
   if not isinstance(messages,dict) or messages.get('success') is not True or not isinstance(meta,dict) or not isinstance(rows,list):
    raise ValueError('Invalid official Berlin assemblies JSON envelope')
   if type(meta.get('count')) is not int or meta['count']!=len(rows) or not 0<len(rows)<=5000:
    raise ValueError('Incomplete, empty or oversized official Berlin assemblies JSON')
   keys=('datum','von','bis','thema','plz','strasse_nr','aufzugsstrecke')
   header=('Datum','Von','Bis','Thema','PLZ','Versammlungsort','Aufzugsstrecke')
   if any(not isinstance(row,dict) or any(k not in row or not isinstance(row[k],str) for k in keys) for row in rows):
    raise ValueError('Invalid official Berlin assemblies JSON row')
   table=['<table><tr>'+''.join('<th>'+v+'</th>' for v in header)+'</tr>']
   for row in rows:
    table.append('<tr>'+''.join('<td>'+escape(row[k])+'</td>' for k in keys)+'</tr>')
   table.append('</table>')
   raw=''.join(table).encode('utf-8')
  return parse_demonstrations(raw)
 if kind=='travel':
  root=ET.fromstring(raw); rows=[]
  for item in root.findall('./channel/item'):
   title=(item.findtext('title') or '').strip();url=(item.findtext('link') or '').strip()
   if title and url.startswith('https://www.auswaertiges-amt.de/'):
    rows.append(dict(title=title,url=url,published=item.findtext('pubDate')))
  if not rows: raise ValueError('No valid official travel items')
  return dict(updates=rows[:120],type='recent_updates_not_complete_warnings',sourceTime=root.findtext('./channel/lastBuildDate'))
 text=raw.decode('utf-8-sig').strip()
 if kind=='dwd' and text.startswith('warnWetter.loadWarnings('):
  if not text.endswith((');',')')): raise ValueError('Invalid DWD wrapper')
  text=text[len('warnWetter.loadWarnings('):].removesuffix(';').removesuffix(')')
 d=json.loads(text)
 if kind=='nina':
  if not isinstance(d,list) or any(not isinstance(x,dict) or not x.get('id') for x in d):raise ValueError('Invalid NINA dashboard')
  return dict(warnings=d,sourceTime=None,scope='Karlsruhe (ARS 082120000000), keine bundesweite NINA-Abdeckung')
 if kind=='dwd':
  if not isinstance(d,dict) or not isinstance(d.get('warnings'),dict):raise ValueError('Invalid DWD schema')
  source_time=d.get('time'); rows=[]
  for district,items in d['warnings'].items():
   if not isinstance(items,list):raise ValueError('Invalid DWD district')
   for w in items:
    if not isinstance(w,dict):raise ValueError('Invalid DWD warning')
    rows.append(dict(district=str(district),title=str(w.get('headline') or w.get('event') or 'Wetterwarnung'),region=w.get('regionName',''),level=w.get('level'),start=w.get('start'),end=w.get('end'),description=w.get('description','')))
  if isinstance(source_time,(float,int)):
   age=(dt.datetime.now(dt.timezone.utc).timestamp()*1000-source_time)/1000
   if not -300<=age<=7200:raise ValueError('DWD source timestamp outside freshness window')
  return dict(warnings=rows,sourceTime=source_time,scope='Deutschland; DWD-Warnregionen, keine exakten Warnpolygone')
 if kind=='gdacs':
  if not isinstance(d,dict) or not isinstance(d.get('features'),list):raise ValueError('Invalid GDACS schema')
  rows=[]
  for f in d['features']:
   p=f.get('properties') or {};g=f.get('geometry') or {};c=g.get('coordinates')
   if g.get('type')!='Point' or not isinstance(c,list) or len(c)<2:continue
   try:lon,lat=float(c[0]),float(c[1])
   except (TypeError,ValueError):continue
   if not all(map(math.isfinite,(lon,lat))) or not (-180<=lon<=180 and -90<=lat<=90):continue
   link=p.get('url') or {};link=link.get('report') or link.get('details') if isinstance(link,dict) else link
   if not isinstance(link,str) or not link.startswith('https://www.gdacs.org/'):link='https://www.gdacs.org/'
   rows.append(dict(id=str(p.get('eventid') or f.get('id') or ''),type=p.get('eventtype',''),title=p.get('name') or p.get('eventname') or p.get('description') or 'GDACS',level=p.get('alertlevel','unknown'),lat=lat,lon=lon,url=link,sourceTime=p.get('datemodified'),startsAt=p.get('fromdate'),endsAt=p.get('todate')))
  return dict(events=rows[:500],sourceTime=None,scope='GDACS veröffentlichte weltweite Ereignisse; keine lückenlose lokale Gefahrenabdeckung')
 if kind=='cyber':
  if not isinstance(d,dict) or not isinstance(d.get('vulnerabilities'),list) or not d.get('dateReleased'):raise ValueError('Invalid CISA KEV schema')
  rows=[x for x in d['vulnerabilities'] if isinstance(x,dict) and str(x.get('cveID','')).startswith('CVE-')]
  if not rows:raise ValueError('Empty CISA KEV catalog')
  return dict(vulnerabilities=rows,sourceTime=d['dateReleased'],dateReleased=d['dateReleased'],scope='CISA Known Exploited Vulnerabilities, keine Feststellung lokaler Vorfälle')
 raise ValueError('Unknown source')

def assembly_archive(previous, source):
 """Only a structurally valid original Berlin snapshot may be retained."""
 try:
  if not isinstance(previous,dict) or previous.get('source')!=source:return None
  if not isinstance(previous.get('updated_at'),str) or previous.get('retrievedAt')!=previous['updated_at']:return None
  stamp=dt.datetime.fromisoformat(previous['updated_at'].replace('Z','+00:00'))
  if stamp.tzinfo is None or stamp>dt.datetime.now(dt.timezone.utc)+dt.timedelta(minutes=5):return None
  events=previous['events']
  if not isinstance(events,list) or len(events)>5000:return None
  if any(not isinstance(e,dict) or any(not isinstance(e.get(k),str) for k in ['id','title','city','start','location','url']) or not e['url'].startswith('https://www.berlin.de/polizei/') for e in events):return None
  if len({e['id'] for e in events})!=len(events):return None
  return dict(previous)
 except (KeyError,TypeError,ValueError):return None

def refresh_one(kind):
 name,url=URLS[kind];checked=now()
 try:
  if kind=='nina-national':
   from nina_national import collect
   try:previous=json.loads((ROOT/name).read_text())
   except (ValueError,OSError):previous=None
   data=collect(fetch,previous)
  elif kind=='cert-bund':
   from additional_sources import collect_cert
   data=collect_cert(fetch)
  elif kind=='utility-publications':
   from utility_publications import enrich_recent
   data=enrich_recent(parse(kind,fetch(url)),fetch)
  elif kind=='demonstrations':
   from assembly_calendar import collect as collect_calendar
   try:previous=json.loads((ROOT/name).read_text())
   except (ValueError,OSError):previous=None
   calendar=collect_calendar(fetch,previous.get('calendar') if isinstance(previous,dict) else None)
   try:data=parse(kind,fetch(url))
   except Exception as primary_error:
    # A Berlin outage must not suppress a separately validated calendar result.
    # Preserve the last successful Berlin clock, including on an initial outage.
    retained=assembly_archive(previous,url)
    if retained is None and calendar.get('ok') is not True:
     # Neither source produced a usable result. Do not replace any existing file.
     raise
    data=retained or dict(events=[],updated_at=None,retrievedAt=None,source=url,sourceTime=None,coverage='Kein bestätigter Berliner Terminbestand; keine Aussage über stattfindende Versammlungen.')
    checked=now();error=f'{type(primary_error).__name__}: {primary_error}'
    data.update(calendar=calendar,berlinStatus=dict(ok=False,checkedAt=checked,error=error))
    atomic(name,data)
    return kind,dict(ok=False,checkedAt=checked,lastSuccessfulAt=data['updated_at'],source=url,file=name,error=error,retained=data['updated_at'] is not None)
   data.update(calendar=calendar,berlinStatus=dict(ok=True,checkedAt=now()))
  elif kind=='gdacs':
   try:data=parse(kind,fetch(url))
   except (TimeoutError,urllib.error.URLError) as primary_error:
    # Access denials, rate limits, invalid content and DNS failures never switch paths.
    if isinstance(primary_error,urllib.error.HTTPError) or not (isinstance(primary_error,TimeoutError) or isinstance(getattr(primary_error,'reason',None),TimeoutError)):
     raise
    from gdacs_rss import timeout_fallback,TIMEOUT_FALLBACK
    try:previous=json.loads((ROOT/name).read_text())
    except (ValueError,OSError):previous=None
    try:data=timeout_fallback(fetch(TIMEOUT_FALLBACK),previous)
    except Exception as fallback_error:
     raise RuntimeError(f'GDACS primary timed out; documented weekly fallback failed ({fallback_error}); retained previous data; contact https://www.gdacs.org/About/contactus.aspx') from fallback_error
    url=TIMEOUT_FALLBACK
    data['fallbackReason']='Primary GDACS RSS transport timed out; using the officially documented seven-day feed'
  elif kind=='travel':
   # RSS is only a list of recent changes, never a complete country archive.
   # A recovered RSS transport must not downgrade validated OpenData coverage.
   try:parse(kind,fetch(url))
   except (SourceVerificationRequired,urllib.error.URLError,TimeoutError,ValueError,ET.ParseError) as rss_error:
    rss_reason=str(rss_error)
   else:rss_reason='RSS available but limited to recent updates; complete OpenData country details required'
   from travel_opendata import collect,SOURCE
   try:previous=json.loads((ROOT/name).read_text())
   except (ValueError,OSError):previous=None
   try:data=collect(fetch,previous)
   except Exception as api_error:
    raise RuntimeError(f'AA RSS status ({rss_reason}); documented OpenData fallback failed ({api_error}); retained previous data; contact https://www.diplo.de/kontakt') from api_error
   url=SOURCE
   data['fallbackReason']=rss_reason
  elif kind=='cyber':
   try:data=parse(kind,fetch(url))
   except (urllib.error.URLError,TimeoutError,ValueError) as primary_error:
    from cisa_mirror import collect as collect_mirror,MIRROR
    try:previous=json.loads((ROOT/name).read_text())
    except (ValueError,OSError):previous=None
    try:data=collect_mirror(fetch,previous)
    except Exception as mirror_error:
     raise RuntimeError(f'CISA primary failed ({primary_error}); official mirror failed ({mirror_error}); retained previous data') from mirror_error
    data['fallbackReason']=f'{type(primary_error).__name__}: {primary_error}'
    url=MIRROR
  else:data=parse(kind,fetch(url))
  retrieved=now()
  data.update(updated_at=retrieved,retrievedAt=retrieved,source=url)
  atomic(name,data)
  return kind,dict(ok=True,checkedAt=retrieved,lastSuccessfulAt=retrieved,source=url,sourceTime=data.get('sourceTime'),file=name)
 except Exception as exc:
  p=ROOT/name;last=None
  try:last=json.loads(p.read_text()).get('updated_at')
  except (OSError,ValueError):pass
  return kind,dict(ok=False,checkedAt=checked,lastSuccessfulAt=last,source=url,file=name,error=f'{type(exc).__name__}: {exc}',retained=p.exists())

def main(kinds=None):
 kinds=kinds or list(URLS)
 with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:results=dict(pool.map(refresh_one,kinds))
 p=ROOT/'source-status.json'
 try:old=json.loads(p.read_text()).get('sources',{})
 except (ValueError,OSError):old={}
 old.update(results);atomic('source-status.json',dict(checkedAt=now(),sources=old))
 for kind,result in results.items():print(kind,'OK' if result['ok'] else result['error'])
 return 0 if all(x['ok'] for x in results.values()) else 1
if __name__=='__main__':sys.exit(main(sys.argv[1:] or None))



