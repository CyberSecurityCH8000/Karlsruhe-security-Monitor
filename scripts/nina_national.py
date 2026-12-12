"""Bounded read-only NINA channel snapshots; no claim of complete incident coverage."""
import concurrent.futures,datetime as dt,json,math,re
from html import unescape
from urllib.parse import quote
BASE='https://warnung.bund.de/api31/'
CHANNELS=('mowas','katwarn','biwapp','police','lhp')
def now():return dt.datetime.now(dt.timezone.utc).isoformat()
def text(s):return unescape(re.sub(r'<[^>]*>',' ',str(s or ''))).strip()
def index(raw):
 d=json.loads(raw)
 if not isinstance(d,list) or any(not isinstance(x,dict) or not re.fullmatch(r'[A-Za-z0-9._-]{1,250}',str(x.get('id','')))for x in d):raise ValueError('Invalid NINA national index')
 return d

def geometry(d):
 if not isinstance(d,dict) or d.get('type')!='FeatureCollection' or not isinstance(d.get('features'),list):raise ValueError('Invalid NINA geometry')
 def coords(c,depth=0):
  if depth>8 or not isinstance(c,list) or not c:raise ValueError('Invalid NINA coordinates')
  if isinstance(c[0],(float,int)):
   if len(c)<2 or not all(isinstance(v,(float,int)) and math.isfinite(v)for v in c[:2]) or not(-180<=c[0]<=180 and -90<=c[1]<=90):raise ValueError('Invalid NINA point')
  else:
   for v in c:coords(v,depth+1)
 for f in d['features']:
  g=f.get('geometry') or {}
  if g.get('type')not in {'Point','MultiPoint','LineString','MultiLineString','Polygon','MultiPolygon'}:raise ValueError('Unsupported NINA geometry')
  coords(g.get('coordinates'))
 return d

def detail(d,identifier):
 if d.get('identifier')!=identifier or d.get('scope')!='Public' or not isinstance(d.get('info'),list):raise ValueError('Invalid NINA warning detail')
 if d.get('status')!='Actual':return None
 info=next((x for x in d['info']if str(x.get('language','')).lower() in {'de','de-de'}),None)
 if not info or not info.get('headline'):raise ValueError('Missing German warning information')
 sent=d.get('sent')
 for value in [sent,info.get('onset'),info.get('effective'),info.get('expires')]:
  if value and dt.datetime.fromisoformat(value.replace('Z','+00:00')).tzinfo is None:raise ValueError('NINA timestamp without timezone')
 return dict(id=identifier,title=text(info['headline']),description=text(info.get('description')),instruction=text(info.get('instruction')),sourceTime=sent,startsAt=info.get('onset')or info.get('effective'),endsAt=info.get('expires'),msgType=d.get('msgType'),severity=info.get('severity'),certainty=info.get('certainty'),area=[text(a.get('areaDesc'))for a in info.get('area',[])],source=BASE+'warnings/'+quote(identifier,safe='')+'.json',url=BASE+'warnings/'+quote(identifier,safe='')+'.json',geometry=None)

def collect(fetch,previous=None):
 previous=previous or {};old={x['id']:x for x in previous.get('items',[])};stamp=now()
 def channel(k):return k,index(fetch(BASE+k+'/mapData.json'))
 with concurrent.futures.ThreadPoolExecutor(max_workers=4)as pool: channels=dict(pool.map(channel,CHANNELS))
 ids={}
 for k,rows in channels.items():
  for x in rows:ids.setdefault(x['id'],[]).append(k)
 if len(ids)>128:raise ValueError('NINA national index exceeds bounded detail budget; last snapshot preserved')
 def warning(identifier):
  try:
   row=detail(json.loads(fetch(BASE+'warnings/'+quote(identifier,safe='')+'.json')),identifier)
   if row is None:return None
   row['retrievedAt']=now();row['channels']=ids[identifier]
   try:row['geometry']=geometry(json.loads(fetch(BASE+'warnings/'+quote(identifier,safe='')+'.geojson')))
   except Exception as e:row['geometryError']=type(e).__name__+': '+str(e)
   return row
  except Exception as e:
   if identifier not in old:raise
   return {**old[identifier],'retained':True,'error':type(e).__name__+': '+str(e),'checkedAt':stamp}
 with concurrent.futures.ThreadPoolExecutor(max_workers=6)as pool:items=[x for x in pool.map(warning,sorted(ids))if x]
 archive={x['id']:x for x in previous.get('archive',[])}
 for identifier,row in old.items():
  if identifier not in ids:archive[identifier]={**row,'archivedAt':stamp,'archiveReason':'Nicht mehr im Quellindex; keine technische Entwarnung daraus abgeleitet.'}
 for row in items:
  expired=False
  if row.get('endsAt'):
   try:expired=dt.datetime.fromisoformat(row['endsAt'].replace('Z','+00:00'))<dt.datetime.now(dt.timezone.utc)
   except ValueError:pass
  if row['msgType']=='Cancel' or expired:
   archive[row['id']]={**row,'archivedAt':stamp,'archiveReason':'CAP-Cancel'if row['msgType']=='Cancel'else 'Veröffentlichtes CAP-Zeitfenster abgelaufen; keine technische Entwarnung.'}
  else:archive.pop(row['id'],None)
 active=[x for x in items if x['id']not in archive]
 return dict(items=active,archive=list(archive.values())[-500:],channels={k:{'url':BASE+k+'/mapData.json','count':len(v),'retrievedAt':stamp}for k,v in channels.items()},sourceTime=None,scope='Deutschlandweite NINA-Indexkanäle MoWaS/KATWARN/BIWAPP/Polizei/LHP; LHP sind veröffentlichte Hochwasser-CAP-Warnungen über BBK, keine vollständige Pegel- oder HVZ-Vorhersageabdeckung. DWD separat; keine vollständige Einsatzlage.',license='Keine pauschale freie Lizenz für alle Herausgeber behauptet; amtliche Originale und deren Hinweise beachten.',attribution='Warnung.bund.de / BBK und jeweilige herausgebende Behörden',errors=[{'id':x['id'],'error':x.get('error')or x.get('geometryError')}for x in items if x.get('error')or x.get('geometryError')])
