"""Export only six licensed public road feeds; no private editorial/Page content."""
import argparse,gzip,json,math,tempfile
from pathlib import Path
SOURCES=('adb-short','adb-long','bw-roads','nrw-roads','bb-roads','munich-roads')
FIELDS=('id','title','impact','from','to','fromTimestamp','toTimestamp','timeNote','roadNumber','provider','sources','license','geometryKind','bbox','municipality','municipalityAGS','direction','checkedAt','updatedAt','sourceId')
def coordinates(g):
 if g['type']=='GeometryCollection':
  for child in g['geometries']:yield from coordinates(child)
 else:
  def visit(x):
   if isinstance(x,list)and len(x)>=2 and isinstance(x[0],(int,float)):
    if not all(isinstance(v,(int,float))and math.isfinite(v)for v in x[:2])or not(-180<=x[0]<=180 and -90<=x[1]<=90):raise ValueError('Invalid source coordinate')
    yield x
   elif isinstance(x,list):
    for child in x:yield from visit(child)
   else:raise ValueError('Invalid source geometry')
  yield from visit(g['coordinates'])
def write(path,value):
 raw=json.dumps(value,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode()
 for marker in (b'goodvenus',b'page_6b0984',b'OAI-Sites-Authorization',b'Bearer ',b'@gmail.com'):
  if marker.lower()in raw.lower():raise ValueError('Private reference in proposed export')
 path.write_bytes(gzip.compress(raw,mtime=0))
def export_into(source,output):
 output.mkdir(parents=True,exist_ok=True);data=json.loads(gzip.decompress((source/'web-static/germany/projects.json.gz').read_bytes()));registry=json.loads(gzip.decompress((source/'web-static/germany/cities.json.gz').read_bytes()));check=json.loads((source/'research/updates/last-check.json').read_text());rows=[];geometries={s:{}for s in SOURCES}
 for p in data['projects']:
  if p.get('sourceId')not in SOURCES:continue
  if not p.get('license')or not p.get('sources'):raise ValueError('Missing licensed source')
  row={k:p[k]for k in FIELDS if k in p};g=p.get('geometry')
  if g and p.get('geometryKind')=='official':
   pts=list(coordinates(g))
   if not pts:raise ValueError('Empty official source geometry')
   geometries[p['sourceId']][p['id']]=g
   row['bbox']=[min(x[0]for x in pts),min(x[1]for x in pts),max(x[0]for x in pts),max(x[1]for x in pts)]
  else:row['bbox']=None
  rows.append(row)
 for s,g in geometries.items():write(output/(s+'.json.gz'),{'checkedAt':check['checkedAt'],'geometries':g})
 write(output/'index.json.gz',{'schemaVersion':1,'checkedAt':check['checkedAt'],'projects':rows,'sources':[{k:s[k]for k in ['id','name','url','feed','license','licenseUrl','coverage','publishedAt']if k in s}for s in data['sources']if s.get('id')in SOURCES],
  'coverage':'Sechs amtliche Straßenfeeds: Autobahnen bundesweit sowie BW, NRW, Brandenburg und München. Kein vollständiger deutscher Baustellenbestand; Quellabschnitte können zur selben Gesamtmaßnahme gehören.',
  'geometryFiles':{s:s+'.json.gz'for s in SOURCES}})
 write(output/'cities.json.gz',{k:registry[k]for k in ['municipalities','license','coordinateNote','source','sourcePage','territorialAsOf','coordinateAsOf']if k in registry})
 (output/'status.json').write_text(json.dumps({'checkedAt':check['checkedAt'],'projects':len(rows),'geometries':sum(len(v)for v in geometries.values())},ensure_ascii=False)+'\n')
 return {'projects':len(rows),'geometries':sum(len(v)for v in geometries.values()),'municipalities':len(registry['municipalities']),'checkedAt':check['checkedAt']}
def export(source,output):
 output.mkdir(parents=True,exist_ok=True)
 with tempfile.TemporaryDirectory()as tmp:
  stage=Path(tmp);result=export_into(source,stage)
  for file in stage.iterdir(): (output/file.name).write_bytes(file.read_bytes())
 return result
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('output',type=Path);a=p.parse_args();print(json.dumps(export(a.source,a.output)))
