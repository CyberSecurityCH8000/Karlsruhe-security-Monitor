"""Allowlisted historical public transport plan; no private Page or runtime data."""
import argparse,copy,gzip,hashlib,json,math
from pathlib import Path
LINE=('id','kind','color','summary','preNote','notes','sources','historicalNotes')
PHASE=('state','summary','notes','geometryIncomplete','publicationAt')
VARIANT=('id','direction','label','headsign','geometrySource','referenceDate','outerStart','outerEnd','missing','geometry','detourGeometry')
STOP=('id','group','name','coordinates','platform','status')
def point(p):
 if not isinstance(p,list)or len(p)!=2 or not all(isinstance(v,(int,float))and not isinstance(v,bool)and math.isfinite(v)for v in p)or not(-180<=p[0]<=180 and -90<=p[1]<=90):raise ValueError('Invalid original point')
def export(source,output):
 raw=source.read_bytes();d=json.loads(raw);v=d['validity']
 if v.get('kind')!='archived-plan'or not v.get('until'):raise ValueError('Expected explicitly archived plan')
 result={'schemaVersion':1,'checkedAt':d['checkedAt'],'validity':copy.deepcopy(v),'editorialReview':d.get('editorialReview',{}),'phases':d['phases'],'lines':[],
  'sourceSha256':hashlib.sha256(raw).hexdigest(),'coverage':'Historischer Karlsruher Plan21.–31.10.2026; keine heutigen Fahrwege, Sollzeiten, Prognosen oder GPS.',
  'attribution':'Eigene kartografische Aufbereitung; KVV/VBK/AVG, KVV-EFA/GTFS sowie OpenStreetMap-Mitwirkende für ausdrücklich bezeichnete Straßenwege.',
  'license':'Betreiberoriginale unterliegen den Hinweisen der Herausgeber; OpenStreetMap-Anteile ODbL. Keine pauschale Lizenzfreiheit behauptet.',
  'licenseUrl':'https://www.openstreetmap.org/copyright','gaps':['Keine aktuellen Fahrwege aus dem Oktoberplan ableiten','S4/S5/S51: unbekannte Anschluss- und Wendestücke bleiben Lücken','Sportpark: damaliger vorläufiger Endtermin ist kein Freigabebeleg','14X nur an Schultagen; Nachtlinien nur in vorgesehenen Nächten','Keine Sollfahrplantabellen oder private Routing-API migriert']}
 for line in d['lines']:
  row={k:copy.deepcopy(line[k])for k in LINE if k in line};row['phases']={}
  for phase in d['phases']:
   key=phase['id'];p=line['phases'][key];seen=set()
   while p.get('inherits'):
    ref=p['inherits']
    if ref in seen:raise ValueError('Cyclic phase inheritance')
    seen.add(ref);p=line['phases'][ref]
   out={k:copy.deepcopy(p[k])for k in PHASE if k in p};out['variants']=[];out['omitted']=[{k:s[k]for k in STOP if k in s}for s in p.get('omitted',[])]
   for s in out['omitted']:point(s['coordinates'])
   for variant in p['variants']:
    v={k:copy.deepcopy(variant[k])for k in VARIANT if k in variant};v['stops']=[{k:s[k]for k in STOP if k in s}for s in variant['stops']]
    for s in v['stops']:point(s['coordinates'])
    for field in ('geometry','detourGeometry'):
     for part in v.get(field,[]):
      if len(part)<2:raise ValueError('Incomplete original line segment')
      for co in part:point(co)
    out['variants'].append(v)
   row['phases'][key]=out
  result['lines'].append(row)
 encoded=json.dumps(result,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode()
 for marker in (b'goodvenus',b'page_6b0984',b'appgprj_',b'Bearer ',b'OAI-Sites-Authorization',b'@gmail.com'):
  if marker.lower()in encoded.lower():raise ValueError('Private reference in proposed export')
 output.parent.mkdir(parents=True,exist_ok=True);output.write_bytes(gzip.compress(encoded,mtime=0))
 return result
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('output',type=Path);a=p.parse_args();d=export(a.source,a.output);print(json.dumps({'lines':len(d['lines']),'phases':len(d['phases']),'sourceSha256':d['sourceSha256']}))
