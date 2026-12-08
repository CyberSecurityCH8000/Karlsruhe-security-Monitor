import csv, io, json, zipfile, urllib.request, urllib.parse, datetime, pathlib, collections, time
from zoneinfo import ZoneInfo
def get_once(url,limit):
    with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Karlsruhe-Security-Monitor/1.0 (VVS GTFS)'}),timeout=90) as r:
        if urllib.parse.urlsplit(r.geturl()).scheme!='https': raise ValueError('insecure redirect')
        b=r.read(limit+1)
        if len(b)>limit: raise ValueError('size limit')
        return b
def get(url,limit):
    for i in range(3):
        try: return get_once(url,limit)
        except (OSError, ValueError):
            if i==2: raise
            time.sleep(5*(i+1))
meta=json.loads(get('https://mobidata-bw.de/api/3/action/resource_show?id=95e056e2-e75b-4fa3-a3e6-31915641517d',2000000))
url=meta['result']['url']
if urllib.parse.urlsplit(url).hostname!='download.vvs.de' or not url.startswith('https://'): raise ValueError('unexpected source')
with zipfile.ZipFile(io.BytesIO(get(url,250000000))) as z:
    def rows(name):
        with z.open(name) as f:
            yield from csv.DictReader(io.TextIOWrapper(f,encoding='utf-8-sig',newline=''))
    def kind(r):
        t=int(r['route_type']); n=r.get('route_short_name','').strip().upper()
        if t in (0,1,900,901,902,903,904,905,906): return 'tram'
        if t==3 or 700<=t<=899: return 'bus'
        if t==2 or 100<=t<=199:
            return 's' if (n.startswith('S') and n[1:].strip().isdigit()) or t==109 else 'rail'
        return 'other'
    today=datetime.datetime.now(ZoneInfo('Europe/Berlin')).strftime('%Y%m%d')
    active=False
    if 'calendar.txt' in z.namelist():
        active=any(r['start_date']<=today<=r['end_date'] for r in rows('calendar.txt'))
    if not active and 'calendar_dates.txt' in z.namelist():
        active=any(r['date']==today and r['exception_type']=='1' for r in rows('calendar_dates.txt'))
    if not active: raise ValueError('GTFS has no current service date')
    routes={r['route_id']:{'id':r['route_id'],'name':r.get('route_short_name') or r.get('route_long_name') or r['route_id'],'long':r.get('route_long_name',''),'kind':kind(r)} for r in rows('routes.txt')}
    stops=[]
    for s in rows('stops.txt'):
        try: lat,lon=float(s['stop_lat']),float(s['stop_lon'])
        except (ValueError,TypeError): continue
        if -90<=lat<=90 and -180<=lon<=180 and s.get('stop_name'): stops.append(dict(name=s['stop_name'],lat=round(lat,5),lon=round(lon,5)))
    associations=collections.defaultdict(set)
    for t in rows('trips.txt'):
        if t.get('shape_id') and t['route_id'] in routes: associations[t['shape_id']].add(t['route_id'])
    shapes=collections.defaultdict(list)
    for p in rows('shapes.txt'):
        if p['shape_id'] not in associations: continue
        lat,lon=float(p['shape_pt_lat']),float(p['shape_pt_lon'])
        if not (-90<=lat<=90 and -180<=lon<=180): raise ValueError('coordinates')
        shapes[p['shape_id']].append((int(p['shape_pt_sequence']),[round(lon,5),round(lat,5)]))
    features=[]
    for sid,points in shapes.items():
        coords=[p for _,p in sorted(points)]
        if len(coords)<2: continue
        for rid in sorted(associations[sid]):
            r=routes[rid]; features.append({'type':'Feature','geometry':{'type':'LineString','coordinates':coords},'properties':{'route_id':rid,'name':r['name'],'kind':r['kind']}})
    if not (routes and stops and features) or len(routes)>10000 or len(stops)>50000 or len(features)>30000: raise ValueError('incomplete or excessive network')
    data=dict(source='VVS',license='CC BY 4.0',checked_service_date=today,retrieved_at=datetime.datetime.now(datetime.timezone.utc).isoformat(),routes=list(routes.values()),stops=stops,features=features)
    out=json.dumps(data,ensure_ascii=False,separators=(',',':'))
    if len(out.encode())>30000000: raise ValueError('snapshot exceeds limit')
    path=pathlib.Path('stuttgart-netz.json'); tmp=path.with_suffix('.tmp');tmp.write_text(out,encoding='utf-8');tmp.replace(path)
    print(f'{len(routes)} routes, {len(stops)} stops, {len(features)} shapes')
