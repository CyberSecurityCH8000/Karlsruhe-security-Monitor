"""Explicit public-field export from the separately reviewed traffic snapshot.
Run only after source QA. Never export the private Page, hosting config or tokens.
"""
import argparse,gzip,json
from pathlib import Path
def export(source,output):
 d=json.loads(source.read_text());top=['schemaVersion','retrievedAt','sourceTime','license','attribution','documentationUrl','coverage','siteRefresh','gps','gaps']
 keys=['id','title','description','category','periods','validityNote','reviewNote','url','lines','modes','stops','sourceTime','alertSourceTime','retrievedAt','positionType']
 result={k:d[k]for k in top if k in d};result['items']=[{k:x[k]for k in keys if k in x}for x in d['items']]
 raw=json.dumps(result,ensure_ascii=False,separators=(',',':')).encode()
 for forbidden in [b'goodvenus',b'page_6b0984',b'appgprj_',b'Bearer ',b'OAI-Sites-Authorization',b'@gmail.com']:
  if forbidden.lower()in raw.lower():raise ValueError('Private reference in proposed public payload')
 output.parent.mkdir(exist_ok=True,parents=True);output.write_bytes(gzip.compress(raw,mtime=0))
 return len(result['items'])
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('output',type=Path);a=p.parse_args();print('Exported public notices:',export(a.source,a.output))
