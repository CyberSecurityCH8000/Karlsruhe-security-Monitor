"""Official announced assemblies; partial coverage, never a danger classification."""
from html.parser import HTMLParser
from datetime import datetime
from zoneinfo import ZoneInfo
import hashlib
URL='https://www.berlin.de/polizei/service/versammlungsbehoerde/versammlungen-aufzuege/'
class Table(HTMLParser):
 def __init__(self):super().__init__();self.row=None;self.cell=None;self.rows=[]
 def handle_starttag(self,tag,attrs):
  if tag=='tr':self.row=[]
  if tag in ('td','th'):self.cell=[]
  if tag=='br'and self.cell is not None:self.cell.append(' ')
 def handle_data(self,data):
  if self.cell is not None:self.cell.append(data)
 def handle_endtag(self,tag):
  if tag in ('td','th')and self.cell is not None:
   if self.row is not None:self.row.append(' '.join(''.join(self.cell).split()))
   self.cell=None
  if tag=='tr'and self.row is not None:self.rows.append(self.row);self.row=None

def parse(raw,now=None):
 now=now or datetime.now(ZoneInfo('Europe/Berlin'));parser=Table();parser.feed(raw.decode('utf-8-sig'))
 header=['Datum','Von','Bis','Thema','PLZ','Versammlungsort','Aufzugsstrecke']
 if header not in parser.rows:raise ValueError('Official assemblies table headers changed')
 events=[];seen=set();valid_rows=0
 for row in parser.rows:
  if len(row)!=7 or row==header:continue
  date,start,end,title,postcode,place,route=row
  try:day=datetime.strptime(date,'%d.%m.%Y').date()
  except ValueError:continue
  valid_rows+=1
  if valid_rows>5000:raise ValueError('Official assemblies exceed 5000-row budget; last snapshot must be retained')
  if day<now.date():continue
  def local(time):
   try:return datetime.strptime(date+' '+time,'%d.%m.%Y %H:%M').replace(tzinfo=ZoneInfo('Europe/Berlin'))
   except ValueError:return None
  starts=local(start);ends=local(end)
  if starts and ends and ends<starts:ends=None # No guessed next-day ending.
  if ends and ends<now:continue
  if not title:continue
  key=hashlib.sha256('|'.join(row).encode()).hexdigest()[:24]
  if key in seen:continue
  seen.add(key);events.append(dict(id='berlin-'+key,title=title,city='Berlin',state='Berlin',date=date,start=starts.isoformat()if starts else date+' '+start,endsAt=ends.isoformat()if ends else None,location=place,postcode=postcode,routeText=route,url=URL,sourceTime=None,lat=None,lon=None,classification='angekündigte öffentliche Versammlung, keine Gefahrenbewertung'))
 if not valid_rows:raise ValueError('No valid dated official rows; last snapshot must be retained')
 last_day=max((datetime.strptime(e['date'],'%d.%m.%Y').date()for e in events),default=now.date())
 return dict(events=events,sourceTime=None,coverage='Amtlich veröffentlichte Berliner Versammlungen: alle noch nicht abgelaufenen zukünftigen Termine der gelesenen Liste, einschließlich längerfristiger Ankündigungen. Andere Städte/Bundesländer nicht automatisch erfasst.',license='Öffentlich bekanntgemachte faktische Termin-/Ortsangaben der Polizei Berlin, keine eigenständige offene Datenlizenz angegeben; Originalquelle verlinkt.',gaps=['Keine bundesweite Vollständigkeit','Keine Bestätigung der tatsächlichen Durchführung; auch längerfristige Termine bleiben Ankündigungen','Teilweise kein Versammlungsort angegeben; veröffentlichte Aufzugsstrecke separat erhalten','Keine amtlichen Koordinaten in der Tabelle; keine Geocodierung oder erfundene Kartenpunkte','Individuelle Veröffentlichungszeit nicht mitgeliefert'],providerInterval='Quelle laut Anbieter zweimal täglich aktualisiert',windowEnd=last_day.isoformat())
