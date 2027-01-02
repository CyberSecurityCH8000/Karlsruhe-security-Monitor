"""Independent licensed Brandenburg subset; preserve all original dates and the old register."""
import argparse
import datetime as dt
import gzip
import hashlib
import json
from pathlib import Path
import tempfile
import urllib.error
import urllib.request
try:
    from fetch_retry import retry_transient
except ImportError:  # imported as scripts.<module>
    from scripts.fetch_retry import retry_transient
from refresh_bw_construction import validate_geometry

URL='https://ogc-api.geobasis-bb.de/datasets/baustelleninfo/collections/baustelleninfo/items?bulk=true&f=json'
SOURCE='https://ogc-api.geobasis-bb.de/datasets/baustelleninfo'
CRS='http://www.opengis.net/def/crs/OGC/1.3/CRS84'
MAX_BYTES=8_000_000
TEXT_FIELDS=('ID','Art','Baustellen_Beginn','Baustellen_Ende','Ortsangabe','Straßenummner','Verkehrsinformation','Status_Fahrstreifen','Zeitstempel')

def instant(s):
    if not isinstance(s,str): raise ValueError('Missing response time')
    p=dt.datetime.fromisoformat(s.replace('Z','+00:00'))
    if p.tzinfo is None: raise ValueError('Missing response offset')
    return p

def normalize(raw,retrieved_at):
    at=instant(retrieved_at)
    if not isinstance(raw,dict) or raw.get('type')!='FeatureCollection' or raw.get('crs')!=CRS:
        raise ValueError('Invalid BB collection or CRS')
    features=raw.get('features')
    if not isinstance(features,list) or not 1<=len(features)<=20000:
        raise ValueError('Empty or oversized BB collection')
    if not isinstance(raw.get('links'),list) or any(not isinstance(x,dict) for x in raw['links']): raise ValueError('Invalid pagination links')
    if any(type(raw.get(k)) is not int or raw[k]!=len(features) for k in ('numberMatched','numberReturned')) or any(x.get('rel')=='next' for x in raw.get('links',[])):
        raise ValueError('Incomplete BB result')
    if instant(raw.get('timeStamp',''))>at+dt.timedelta(minutes=1): raise ValueError('Future response time')
    ids=set()
    for feature in features:
        if not isinstance(feature,dict) or feature.get('type')!='Feature' or feature.get('srsName')!=CRS: raise ValueError('Invalid feature CRS')
        p=feature.get('properties')
        if not isinstance(p,dict) or any(not isinstance(p.get(k),str) for k in TEXT_FIELDS) or not p['ID'] or p['ID'] in ids:
            raise ValueError('Missing/duplicate BB identity or fields')
        ids.add(p['ID'])
        for k in ('Baustellen_Beginn','Baustellen_Ende','Zeitstempel'):
            if dt.date.fromisoformat(p[k]).isoformat()!=p[k]: raise ValueError('Invalid original date')
        if p['Baustellen_Ende']<p['Baustellen_Beginn']: raise ValueError('Reversed validity')
        validate_geometry(feature.get('geometry'))
    return {'schemaVersion':1,'sourceId':'bb-roads','sourceUrl':SOURCE,'feedUrl':URL,
            'license':'Datenlizenz Deutschland – Namensnennung 2.0','licenseUrl':'https://www.govdata.de/dl-de/by-2-0',
            'attribution':'Landesbetrieb Straßenwesen Brandenburg / LGB','retrievedAt':retrieved_at,
            'sourceTime':None,'responseTime':raw['timeStamp'],'gps':False,'featureCount':len(features),
            'coverage':'Veröffentlichte Baustellen und Sperrungen an Bundes-, Landes- und Kreisstraßen in Brandenburg; keine vollständige Kommunal- oder GPS-Abdeckung.',
            'data':raw}

def refresh(output,opener=urllib.request.urlopen):
    def fetch_once():
        with opener(URL,timeout=30) as response:
            if response.status!=200: raise urllib.error.HTTPError(URL,response.status,'Unexpected HTTP status',{},None)
            if response.geturl()!=URL: raise ValueError('Unexpected HTTP redirect')
            return response.read(MAX_BYTES+1)
    body=retry_transient(fetch_once,label='BB construction fetch')
    if len(body)>MAX_BYTES: raise ValueError('Oversized BB response')
    result=normalize(json.loads(body),dt.datetime.now(dt.timezone.utc).isoformat())
    result['responseSha256']=hashlib.sha256(body).hexdigest()
    content=gzip.compress(json.dumps(result,ensure_ascii=False,allow_nan=False).encode(),mtime=0)
    output=Path(output);output.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=output.parent,delete=False) as staged:
        tmp=Path(staged.name)
        try: staged.write(content);staged.flush()
        except BaseException: tmp.unlink(missing_ok=True);raise
    try: tmp.replace(output)
    finally: tmp.unlink(missing_ok=True)
    return result

def refresh_due(output):
    """The provider updates daily; bound polling to at most one actual fetch per 45 minutes."""
    try:
        existing=json.loads(gzip.decompress(Path(output).read_bytes()))
        normalize(existing['data'],existing['retrievedAt'])
        age=(dt.datetime.now(dt.timezone.utc)-instant(existing['retrievedAt'])).total_seconds()
        if existing.get('sourceId')=='bb-roads' and 0<=age<2700:return {'result':'retained-recent-verified-snapshot','retrievedAt':existing['retrievedAt']}
    except (OSError,ValueError,TypeError,KeyError):pass
    return refresh(output)

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('output',type=Path);args=parser.parse_args()
    result=refresh_due(args.output);print(json.dumps({k:result[k] for k in ('result','featureCount','retrievedAt','sourceTime','responseTime') if k in result}))
