import json, urllib.request, datetime, re, pathlib
from xml.etree import ElementTree as ET
ROOT=pathlib.Path(__file__).resolve().parents[1]
def fetch(url):
    with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'KarlsruheSecurityMonitor/1.0'}),timeout=45) as r:
        return r.read()
def save(name,data):
    data['updated_at']=datetime.datetime.now(datetime.timezone.utc).isoformat()
    p=ROOT/name
    tmp=p.with_suffix('.tmp')
    tmp.write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf-8')
    tmp.replace(p)
def dwd():
    url='https://www.dwd.de/DWD/warnungen/warnapp/json/warnings.json'
    raw=fetch(url).decode('utf-8').strip()
    if raw.startswith('warnWetter.loadWarnings('): raw=raw[len('warnWetter.loadWarnings('):].rstrip(';').rstrip(')')
    d=json.loads(raw)
    rows=[]
    for district,items in d['warnings'].items():
        for w in items:
            rows.append(dict(district=district,title=w.get('headline',w.get('event','')),region=w.get('regionName',''),level=w.get('level'),start=w.get('start'),end=w.get('end'),description=w.get('description','')))
    save('germany.json',dict(source=url,scope='Deutschland; DWD-Landkreise',warnings=rows))
def gdacs():
    url='https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH'
    d=json.loads(fetch(url))
    rows=[]
    for f in d['features']:
        p=f['properties']; g=f.get('geometry') or {}
        if g.get('type')!='Point': continue
        lon,lat=g['coordinates'][:2]
        link=p.get('url') or {}
        if isinstance(link,dict): link=link.get('report')
        if not isinstance(link,str) or not link.startswith('https://www.gdacs.org/'): link='https://www.gdacs.org/'
        rows.append(dict(id=str(p.get('eventid','')),type=p.get('eventtype',''),title=p.get('name') or p.get('eventname') or p.get('description') or 'GDACS',level=p.get('alertlevel',''),lat=lat,lon=lon,url=link))
    save('global-disasters.json',dict(source=url,events=rows))
def travel():
    url='https://www.auswaertiges-amt.de/static/includes/rss/Reisehinweise-RSS-Feed.xml'
    root=ET.fromstring(fetch(url))
    items=root.findall('./channel/item')
    if not items: raise ValueError('RSS has no items')
    save('travel-updates.json',dict(source=url,type='recent_updates_not_complete_warnings',updates=[dict(title=i.findtext('title'),url=i.findtext('link'),published=i.findtext('pubDate')) for i in items]))
def nina():
    url='https://warnung.bund.de/api31/dashboard/082120000000.json'
    rows=json.loads(fetch(url))
    if not isinstance(rows,list) or any(not isinstance(x,dict) for x in rows):
        raise ValueError('Unexpected NINA dashboard schema')
    save('warnings.json',dict(source=url,warnings=rows))

if __name__=='__main__':
    failed=[]
    for job in (nina,dwd,gdacs,travel):
        try: job()
        except Exception as e:
            failed.append(job.__name__)
            print(job.__name__,str(e))
    if failed: raise SystemExit(1)
