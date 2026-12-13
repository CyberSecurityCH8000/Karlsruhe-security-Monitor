"""Bounded official text notices. No inferred routes, stops or delay predictions."""
import concurrent.futures,datetime as dt,json,re,hashlib
from html.parser import HTMLParser
from pathlib import Path
from zoneinfo import ZoneInfo
from urllib.parse import urljoin,urlparse
from urllib.error import HTTPError,URLError
HOSTS={'www.kvv.de','www.avg.info'}
class Page(HTMLParser):
 def __init__(self):
  super().__init__();self.main=0;self.ignore=0;self.parts=[];self.links=[];self.href=None;self.label=[];self.headings=[];self.heading=None;self.line_headings=[];self.line_heading=None
 def handle_starttag(self,tag,attrs):
  if tag=='main':self.main+=1
  if tag in ('script','style'):self.ignore+=1
  if self.main and tag=='h3' and not self.ignore:self.heading=[]
  if self.main and tag=='h2' and not self.ignore:self.line_heading=[]
  if self.main and tag=='a':self.href=dict(attrs).get('href');self.label=[]
 def handle_data(self,s):
  if self.main and not self.ignore:
   self.parts.append(s)
   if self.heading is not None:self.heading.append(s)
   if self.line_heading is not None:self.line_heading.append(s)
   if self.href:self.label.append(s)
 def handle_endtag(self,tag):
  if tag=='h2' and self.line_heading is not None:
   text=' '.join(' '.join(self.line_heading).split())
   if text:self.line_headings.append(text)
   self.line_heading=None
  if tag=='h3' and self.heading is not None:
   text=' '.join(' '.join(self.heading).split())
   if text:self.headings.append(text)
   self.heading=None
  if tag=='a'and self.href:self.links.append((self.href,' '.join(' '.join(self.label).split())));self.href=None
  if tag in ('script','style'):self.ignore=max(0,self.ignore-1)
  if tag=='main':self.main=max(0,self.main-1)
 @property
 def text(self):return ' '.join(' '.join(self.parts).split())
def parse(raw):
 p=Page();p.feed(raw.decode('utf-8'));return p
def safe(url,hosts=HOSTS):
 u=urlparse(url);return u.scheme=='https'and u.hostname in hosts and not u.username and not u.password
TOKEN=r'(?:SEV(?:\s*\d{1,3}[A-Za-z]?)?|(?:ICE|ECE|MEX|IRE|RE|RB|NL|S|U|X|N)?\d{1,4}[A-Za-z]?|M)(?![\w])'
GROUP=re.compile(r'\b(?:Linie(?:n|\(n\))?|Buslinien?|Tramlinien?)\s*:?\s*('+TOKEN+r'(?:\s*(?:,|/|\+|&|und)\s*'+TOKEN+r')*)',re.I)
def explicit_h2_lines(page):
 # A single original H2 consisting entirely of a comma-separated line list.
 # No prose, date windows, partial matches, guessed IDs or numeric casts.
 headings=list(dict.fromkeys(page.line_headings))
 if len(headings)!=1:return []
 value=headings[0]
 if not re.fullmatch(TOKEN+r'(?:\s*,\s*'+TOKEN+r')+',value,re.I):return []
 values=[' '.join(x.strip().split())for x in value.split(',')]
 if any(re.fullmatch(r'\d{4}',x)for x in values):return []
 return list(dict.fromkeys(values))

def publication_time(body):
 # Only the operator's explicit dated clock. Never derive it from a validity window.
 match=re.search(r"(?<![\d.])(\d{2}\.\d{2}\.\d{4}),\s*(\d{2}:\d{2})\s*Uhr\b",body[:700])
 if not match:return None
 try:
  local=dt.datetime.strptime(' '.join(match.groups()),'%d.%m.%Y %H:%M')
  zone=ZoneInfo('Europe/Berlin'); candidates=set()
  for fold in (0,1):
   value=local.replace(tzinfo=zone,fold=fold)
   if value.astimezone(dt.timezone.utc).astimezone(zone).replace(tzinfo=None)==local:candidates.add(value.isoformat())
  return next(iter(candidates)) if len(candidates)==1 else None
 except ValueError:return None

def notice_metadata(title,body):
 # The headline names affected lines; alternatives elsewhere are not silently added.
 match=GROUP.search(title)or GROUP.search(body)
 lines=list(dict.fromkeys(re.findall(TOKEN,match.group(1),re.I)))if match else []
 lines=[' '.join(x.split())for x in lines]
 window=re.search(r'\bVon \d{2}\.\d{2}\.\d{4}\s+\d{2}:\d{2}\s+Uhr bis \d{2}\.\d{2}\.\d{4}\s+\d{2}:\d{2}\s+Uhr',body)
 if not window:window=re.search(r'\bVom \d{2}\.\d{2}\.\d{4}\s+bis\s+(?:\d{2}\.\d{2}\.\d{4}|auf weiteres)',body)
 period=re.search(r'\bZeitraum\s*:\s*(.+?)(?=\s+(?:Entfall Stadtbahn|Ersatzverkehr|Grund\s*:|Ausnahmen(?:/Sonstiges)?\s*:|Sonstiges\s*:)|$)',body,re.I)
 return {'publicationAt':publication_time(body),'lines':lines,'lineProvenance':'Betroffene Linien laut Betreiberüberschrift'if GROUP.search(title)else'Betroffene Linien laut ausdrücklicher Linienangabe im Originaltext'if match else'Keine sichere Linienangabe',
  'listWindowText':window.group(0)if window else None,
  'validityText':period.group(1).strip()if period and len(period.group(1))<=700 else'Betriebszeitraum im vollständigen Originaltext; Listenfenster ist keine gesicherte Betriebszeitgrenze'}

def confirmed_resolution(item):
 title=item.get('title','');body=item.get('text','')
 return bool(re.search(r'(?:Personenunfall|Signalstörung|Störung|Feuerwehreinsatz|DRK/Notarzteinsatz|Notarzteinsatz).*\b(?:behoben|beendet)$',title,re.I)and not re.search(r'nicht\s+(?:behoben|beendet)',title,re.I)and re.search(r'\b(?:ist beendet|ist behoben|wieder aufgenommen)\b',body,re.I))
def detail_page(fetch,url):
 # One fresh retry for a transient detail response; never retry access/rate denials.
 request=fetch
 for attempt in range(2):
  try:
   p=parse(request(url));body=p.text
   if len(body)<60 or 'Diese Meldung existiert nicht mehr'in body:
    if attempt==0:
     request=getattr(fetch,'fresh',fetch);continue
    raise ValueError('Original removed or invalid; no all-clear inferred')
   return p,body
  except HTTPError as exc:
   if attempt or exc.code not in {500,502,503,504}:raise
  except (TimeoutError,ConnectionResetError):
   if attempt:raise
  except URLError as exc:
   if attempt or not isinstance(exc.reason,(TimeoutError,ConnectionResetError)):raise
  request=getattr(fetch,'fresh',fetch)

def collect(fetch,previous=None):
 stamp=dt.datetime.now(dt.timezone.utc).isoformat();urls={};indexes=[];old={x['id']:x for x in (previous or {}).get('items',[])}
 # An ended original may remain indexed. Keep its saved version available on failure.
 fallback={x['id']:x for x in (previous or {}).get('archive',[])};fallback.update(old)
 for host in sorted(HOSTS):
  index='https://'+host+'/fahrplan/verkehrsmeldungen.html';p=parse(fetch(index));count=0
  for href,label in p.links:
   url=urljoin(index,href)
   if 'detailID' in url and safe(url,{host}):urls[url]=label;count+=1
  if count<3:raise ValueError('Official index empty/changed: '+host)
  indexes.append({'url':index,'count':count,'retrievedAt':stamp})
 if len(urls)>120:raise ValueError('Official detail budget exceeded; previous snapshot preserved')
 def detail(pair):
  url,title=pair
  try:
   p,body=detail_page(fetch,url)
   links=[]
   for href,label in p.links:
    target=urljoin(url,href)
    if safe(target,HOSTS|{'www.vbk.info','projekte.kvv-efa.de'})and target!=url and ('detailID'not in target):
     if '.pdf'in target.lower():links.append({'label':label or 'Offizieller Ersatzfahrplan','url':target})
   # One unambiguous original detail heading; retain the index title otherwise.
   meta=notice_metadata(title,body);lines=meta['lines']
   if not lines:
    lines=explicit_h2_lines(p)
    if lines:meta={**meta,'lines':lines,'lineProvenance':'Betroffene Linien laut eindeutiger amtlicher H2-Liste'}
   headings=list(dict.fromkeys(x for x in p.headings if 5<=len(x)<=260))
   title=headings[0] if len(headings)==1 else title
   return {'id':url,'title':title or 'Offizielle Verkehrsmeldung','text':body,**meta,
    'local':bool(re.search(r'waldstadt|hirtenweg|killesfeld',body,re.I)or {'4','31'}&set(lines)),
    'sourceTime':None,'retrievedAt':stamp,'url':url,'links':links,'positionType':'none'}
  except Exception as e:
   if url not in fallback:raise
   return {**fallback[url],'retained':True,'error':str(e),'checkedAt':stamp}
 with concurrent.futures.ThreadPoolExecutor(max_workers=6)as pool:items=list(pool.map(detail,sorted(urls.items())))
 # Retain exact historical versions across repeated refreshes; absence is no all-clear.
 detail_errors=[{'url':x['url'],'error':x['error'],'retrievedAt':x['retrievedAt']}for x in items if x.get('error')]
 archived={}
 def remember(x):
  key=(x['id'],hashlib.sha256(x.get('text','').encode()).hexdigest())
  if key not in archived:archived[key]=x
 for x in (previous or {}).get('archive',[]):remember(x)
 for x in items:
  if confirmed_resolution(x):remember({**x,'archivedAt':stamp,'archiveReason':'Betreiber bestätigt ausdrücklich die Beendigung; genauer technischer Freigabezeitpunkt nicht genannt.'})
 source_count=len(items);items=[x for x in items if not confirmed_resolution(x)]
 for k,x in old.items():
  if k not in urls:remember({**x,'archivedAt':stamp,'archiveReason':'Nicht mehr im aktuellen Index; keine Entwarnung daraus abgeleitet.'})
 history=sorted(archived.values(),key=lambda x:x.get('archivedAt',''))
 removed=history[-500:]
 return {'schemaVersion':1,'retrievedAt':stamp,'sourceTime':None,'items':items,'sourceNoticeCount':source_count,'detailErrors':detail_errors,'archive':removed,'archiveLimit':500,'archiveTruncated':max(0,len(history)-500),
  'indexes':indexes,'coverage':'KVV- und AVG-Originalmeldungen; keine vollständigen Echtzeitverspätungen oder GPS-Positionen.',
  'license':'Eigene Oberfläche; Originalmeldungen und Fahrplandokumente unterliegen den Hinweisen der jeweiligen Herausgeber.',
  'gaps':['Veröffentlichungszeit nicht automatisch vom Listenfenster ableiten','Haltestellen und Alternativen im vollständigen Originaltext, nicht vollständig strukturiert','Kein zugänglicher durchgehend geprüfter Verspätungsfeed ab fünf Minuten; kein KVV-Push aktiviert']}
def refresh(fetch,root=Path('.')):
 path=root/'kvv-notices.json';status=root/'kvv-source-status.json';stamp=dt.datetime.now(dt.timezone.utc).isoformat()
 previous=json.loads(path.read_text())if path.exists()else {}
 try:prior_state=json.loads(status.read_text())if status.exists()else {}
 except (ValueError,OSError):prior_state={}
 try:
  data=collect(fetch,previous);tmp=path.with_suffix('.json.tmp');tmp.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n');tmp.replace(path)
  errors=[x['error']for x in data['detailErrors']]
  state={'ok':not errors,'partial':bool(errors),'checkedAt':stamp,'lastSuccessfulAt':prior_state.get('lastSuccessfulAt')if errors else data['retrievedAt'],'errors':errors}
  if errors:state['error']=str(len(errors))+' Originaldetails nicht abrufbar; vorherige geprüfte Einzelstände erhalten'
 except Exception as e:
  state={'ok':False,'checkedAt':stamp,'lastSuccessfulAt':prior_state.get('lastSuccessfulAt'),'error':str(e)}
 status.write_text(json.dumps(state,ensure_ascii=False,indent=2)+'\n');return state['ok']
