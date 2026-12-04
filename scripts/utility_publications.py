"""Published network-operator notices, not an outage map or a completeness claim."""
import datetime as dt
from html.parser import HTMLParser
from urllib.parse import urljoin,urlsplit
from zoneinfo import ZoneInfo
BASE='https://www.netzservice-swka.de'
SOURCE=BASE+'/netze/fuer-verbraucher/stoerungsmeldung.php'
class Notices(HTMLParser):
 def __init__(self):
  super().__init__(convert_charrefs=True);self.current=None;self.depth=0;self.capture=[];self.rows=[]
 def handle_starttag(self,tag,attrs):
  attrs=dict(attrs)
  if tag=='article' and 'data-url' in attrs:
   if self.current is not None:raise ValueError('Nested notice')
   self.current={'url':urljoin(BASE,attrs['data-url']),'title':[],'date':[],'summary':[]};self.depth=0
  if self.current is None:return
  if tag in ('img','source','br','input','meta','link','hr'):return
  self.depth+=1
  classes=attrs.get('class','').split()
  field='title' if tag=='h2' else 'date' if 'listEntryDate' in classes else 'summary' if 'listEntryDescription' in classes else None
  if field:self.capture.append((self.depth,field))
 def handle_endtag(self,tag):
  if self.current is None or tag in ('img','source','br','input','meta','link','hr'):return
  self.capture=[c for c in self.capture if c[0]<self.depth];self.depth-=1
  if tag=='article':
   self.rows.append(self.current);self.current=None;self.capture=[]
 def handle_data(self,data):
  if self.current is not None:
   for _,field in self.capture:self.current[field].append(data)
def parse(raw):
 p=Notices();p.feed(raw.decode('utf-8-sig'));p.close()
 if p.current is not None or not 1<=len(p.rows)<=100:raise ValueError('Missing or incomplete operator notices')
 rows=[];seen=set();today=dt.datetime.now(ZoneInfo('Europe/Berlin')).date()
 for record in p.rows:
  x={k:' '.join(' '.join(v).split()) if isinstance(v,list) else v for k,v in record.items()}
  u=urlsplit(x['url'])
  if u.scheme!='https' or u.hostname!='www.netzservice-swka.de' or u.username or u.password or u.port or not u.path.startswith('/netze/aktuelles/meldungen/') or u.query or u.fragment:raise ValueError('Invalid operator original URL')
  try:
   day,month,year=map(int,x['date'].split('.'));date=dt.date(2000+year if year<100 else year,month,day)
  except (ValueError,TypeError):raise ValueError('Missing published day')
  if date>today or not 1<=len(x['title'])<=500 or not 1<=len(x['summary'])<=2000:raise ValueError('Invalid operator notice')
  key=(x['url'],date.isoformat(),x['title'])
  if key in seen:continue
  seen.add(key)
  restored=any(s in x['summary'].lower() for s in ('wiederhergestellt','wieder hergestellt'))
  rows.append(dict(id=x['url'].rsplit('/',1)[-1],title=x['title'],summary=x['summary'],url=x['url'],publishedDate=date.isoformat(),publishedAt=None,status='restoration-published' if restored else 'not-assessed',sector='electricity' if 'strom' in x['title'].lower() else 'unspecified'))
 rows.sort(key=lambda x:x['publishedDate'],reverse=True)
 return dict(schemaVersion=1,items=rows,sourceTime=None,newestPublishedDate=rows[0]['publishedDate'],scope='Öffentliche Veröffentlichungen der Stadtwerke Karlsruhe Netzservice; keine vollständige Ausfallkarte für Strom, Gas, Wasser oder Telekommunikation.',license='Originaltexte: Rechte des Herausgebers; keine pauschale freie Lizenz festgestellt.',gaps=['Veröffentlichtes Datum ist taggenau; Uhrzeit und Quellen-Änderungszeit fehlen.','Alte oder als wiederhergestellt bezeichnete Meldungen sind keine aktuellen Ausfälle. Ein erfolgreicher Abruf ist keine Entwarnung.','Keine vollständige aktuelle Störungsabdeckung; das verlinkte Gemeinschaftsportal und Einzelanschlüsse werden nicht automatisch abgefragt.'])
