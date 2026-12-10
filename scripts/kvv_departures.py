"""Independent official EFA stop board. Never joins old GTFS IDs or creates GPS."""
import datetime as dt,hashlib,re
from html.parser import HTMLParser
from zoneinfo import ZoneInfo
STOP='7000408';ZONE=ZoneInfo('Europe/Berlin')
SOURCE='https://projekte.kvv-efa.de/sl3-alone/XSLT_DM_REQUEST?coordOutputFormat=WGS84%5Bdd.ddddd%5D&includeCompleteStopSeq=1&itdLPxx_directRequest=1&language=de&mergeDep=1&mode=direct&nameInfo_dm=7000408&requestID=0&sessionID=0&std3_commonMacro=dm&std3_contractorMacro=&std3_suggestMacro=std3_suggest&type_dm=any&useRealtime=1'
class Node:
 def __init__(self,tag='',attrs=None):self.tag=tag;self.attrs=attrs or {};self.children=[]
 def all(self):
  for x in self.children:
   if isinstance(x,Node):yield x;yield from x.all()
 def has(self,c):return c in self.attrs.get('class','').split()
 def text(self):return ' '.join(''.join(x if isinstance(x,str) else x.text() for x in self.children).split())
class Tree(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.root=Node();self.stack=[self.root];self.count=0
 def handle_starttag(self,tag,attrs):
  self.count+=1
  if self.count>50000:raise ValueError('HTML node limit')
  node=Node(tag,dict(attrs));self.stack[-1].children.append(node)
  if tag not in ('img','meta','input','source','link','br','hr','wbr','area','embed'):self.stack.append(node)
 def handle_endtag(self,tag):
  for i in range(len(self.stack)-1,0,-1):
   if self.stack[i].tag==tag:self.stack=self.stack[:i];return
 def handle_data(self,t):self.stack[-1].children.append(t)
def one(nodes):
 nodes=list(nodes)
 if len(nodes)!=1:raise ValueError('Missing or ambiguous board field')
 return nodes[0]
def local(value):
 d=dt.datetime.fromisoformat(value)
 if d.tzinfo is not None:raise ValueError('Unexpected EFA timestamp zone')
 a=d.replace(tzinfo=ZONE,fold=0);b=d.replace(tzinfo=ZONE,fold=1)
 if a.utcoffset()!=b.utcoffset():raise ValueError('Ambiguous/nonexistent local source time')
 return a

def moment(date,clock):
 if not re.fullmatch(r'\d{8}',date) or not re.fullmatch(r'\d{2}:\d{2}',clock):raise ValueError('Invalid displayed time')
 return local(f'{date[:4]}-{date[4:6]}-{date[6:8]}T{clock}:00')
def parse(raw,now=None):
 now=now or dt.datetime.now(dt.timezone.utc);p=Tree();p.feed(raw.decode('utf-8-sig'));p.close();nodes=list(p.root.all())
 rows=[n for n in nodes if n.has('std3_departure-line')]
 if not 1<=len(rows)<=200:raise ValueError('Missing/bounded EFA departure rows')
 times={r.attrs.get('data-server-now') for r in rows}
 if len(times)!=1 or None in times:raise ValueError('Inconsistent EFA source time')
 source=local(times.pop());age=(now-source).total_seconds()
 if not -60<=age<=180:raise ValueError('EFA source older than three minutes or future')
 items=[];ids=set();excluded=0
 for row in rows:
  a=row.attrs
  if a.get('data-stop')!=STOP:excluded+=1;continue
  desc=list(row.all());plan=one(n for n in desc if n.has('std3_dm-time') and not n.has('std3_realtime-column')).text();current=one(n for n in desc if n.has('std3_realtime-column')).text()
  planned=moment(a.get('data-date',''),plan)
  if not -1800<=(planned-source).total_seconds()<=86400:raise ValueError('Departure outside board window')
  label_node=one(n for n in desc if n.has('std3_mot-label'));label=label_node.text();line=' '.join(x if isinstance(x,str) else x.text() for x in label_node.children if isinstance(x,str) or not x.has('std3_sr-only')).strip();line=re.sub(r'^(Straßenbahn|Stadtbahn|Anrufsammeltaxi|Bus|Zug)\s*','',line).strip()
  info=one(n for n in desc if n.has('std3_dm-mot-info'));direction=' '.join(x.strip() for x in info.children if isinstance(x,str)).strip();platform=one(n for n in desc if n.has('std3_secFont')).text()
  key=a.get('data-realtime-id','')
  if not key or len(key)>200 or not line or len(line)>40 or not direction or len(direction)>150 or len(platform)>80:raise ValueError('Missing departure identity/direction')
  expected=None;delay=None;cancelled=current.casefold()=='fällt aus'
  if cancelled:
   if not any(n.has('std3_cancelled') for n in desc) or a.get('data-rtime')!='NaNNaN':raise ValueError('Contradictory cancellation')
   status='cancelled'
  elif current:
   raw_time=a.get('data-rtime','')
   encoded=re.fullmatch(r'(\d{8})(\d{0,2})\.00(\d{0,2})\.00',raw_time)
   if not encoded:raise ValueError('Prediction date missing: raw='+repr(raw_time[:80])+'; displayed='+repr(current[:30]))
   expected=moment(encoded.group(1),current)
   if int(encoded.group(2) or '0')!=expected.hour or int(encoded.group(3) or '0')!=expected.minute:raise ValueError('Encoded and displayed prediction disagree')
   delay=int((expected-planned).total_seconds()/60)
   if not -10<=delay<=180:raise ValueError('Implausible prediction delta')
   status='prediction'
  else:status='scheduled-only'
  uid=hashlib.sha256((STOP+'|'+key+'|'+planned.isoformat()).encode()).hexdigest()
  if uid in ids:raise ValueError('Duplicate departure identity')
  ids.add(uid);items.append(dict(id=uid,operatorTripKey=key,line=line,direction=direction,platform=platform,plannedAt=planned.isoformat(),expectedAt=expected.isoformat() if expected else None,delayMinutes=delay,status=status,positionType='none'))
 if not items:raise ValueError('No verified target stop rows')
 items.sort(key=lambda i:i['plannedAt'])
 return dict(schemaVersion=1,stopId=STOP,stopName='Waldstadt Zentrum',sourceTime=source.isoformat(),sourceTimeBasis='EFA data-server-now; Ortszeit Europe/Berlin',items=items,excludedOtherStops=excluded,gps=False,scope='Nur angezeigter Abfahrtshorizont Waldstadt Zentrum, keine vollständige Linie-4- oder Karlsruhe-Abdeckung.',license='Originalquelle KVV/EFA; keine pauschale freie Lizenz festgestellt.',gaps=['Gespeicherte Teilansicht. Nach drei Minuten Quellenalter keine aktuellen Prognosen/Ausfälle daraus ableiten.','Prognose ist keine GPS-Position. Fehlende Prognose ist kein Nachweis von Pünktlichkeit.','Verspätungsminuten aus angezeigter Soll-/Prognosezeit berechnet; Datenfeld data-delay wird nicht verwendet.','Keine Anbindung an ältere GTFS-Routingkennungen; keine neuen Fahrwege. Ursache und Alternativen einzelner Ausfälle fehlen gegebenenfalls.'])
