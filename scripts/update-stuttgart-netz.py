import csv, io, json, zipfile, urllib.request, urllib.parse, datetime, pathlib, collections, time
from zoneinfo import ZoneInfo
from gtfs_service_date import active_services, validate_snapshot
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
    service_date=datetime.datetime.now(ZoneInfo('Europe/Berlin')).date()
    today=service_date.strftime('%Y%m%d')
    active=active_services(rows,z.namelist(),service_date)
    if not active: raise ValueError('GTFS has no current service date')
    routes={r['route_id']:{'id':r['route_id'],'name':r.get('route_short_name') or r.get('route_long_name') or r['route_id'],'long':r.get('route_long_name',''),'kind':kind(r)} for r in rows('routes.txt')}
    stops=[]
    for s in rows('stops.txt'):
        try: lat,lon=float(s['stop_lat']),float(s['stop_lon'])
        except (ValueError,TypeError): continue
        if -90<=lat<=90 and -180<=lon<=180 and s.get('stop_name'): stops.append(dict(name=s['stop_name'],lat=round(lat,5),lon=round(lon,5)))
    associations=collections.defaultdict(set)
    active_trip_count=0
    for t in rows('trips.txt'):
        if t.get('service_id') in active and t['route_id'] in routes: active_trip_count+=1
        if t.get('shape_id') and t['route_id'] in routes: associations[t['shape_id']].add(t['route_id'])
    if not active_trip_count: raise ValueError('GTFS has no active trips for current service date')
    shapes=collections.defaultdict(list)
    for p in rows('shapes.txt'):
        if p['shape_id'] not in associations: continue
        lat,lon=float(p['shape_pt_lat']),float(p['shape_pt_lon'])
        if not (-90<=lat<=90 and -180<=lon<=180): raise ValueError('coordinates')
        shapes[p['shape_id']].append((int(p['shape_pt_sequence']),[round(lon,5),round(lat,5)]))
    # Simplify display geometry only, retaining the original endpoints and route IDs.
    # Tolerance 0.00006 degrees (roughly 4–7 m in this region).
    def simplify(points, tolerance=0.00006):
        if len(points)<3: return points
        keep={0,len(points)-1}; stack=[(0,len(points)-1)]; tol2=tolerance*tolerance
        while stack:
            a,b=stack.pop(); x,y=points[a]; dx=points[b][0]-x; dy=points[b][1]-y; length=dx*dx+dy*dy
            best=tol2; idx=None
            for i in range(a+1,b):
                px,py=points[i]; t=max(0,min(1,((px-x)*dx+(py-y)*dy)/length)) if length else 0
                dist=(px-x-t*dx)**2+(py-y-t*dy)**2
                if dist>best: best=dist; idx=i
            if idx is not None: keep.add(idx); stack.extend(((a,idx),(idx,b)))
        return [points[i] for i in sorted(keep)]
    features=[]; seen=set()
    for sid,points in shapes.items():
        coords=[p for _,p in sorted(points)]
        if len(coords)<2: continue
        coords=simplify(coords)
        signature=tuple(map(tuple,coords))
        for rid in sorted(associations[sid]):
            key=(rid,signature)
            if key in seen: continue
            seen.add(key)
            r=routes[rid]; features.append({'type':'Feature','geometry':{'type':'LineString','coordinates':coords},'properties':{'route_id':rid,'name':r['name'],'kind':r['kind']}})
    if not (routes and stops and features) or len(routes)>10000 or len(stops)>50000 or len(features)>30000: raise ValueError('incomplete or excessive network')
    data=dict(source='VVS',license='CC BY 4.0',checked_service_date=today,active_service_count=len(active),active_trip_count=active_trip_count,geometry_tolerance_degrees=0.00006,retrieved_at=datetime.datetime.now(datetime.timezone.utc).isoformat(),routes=list(routes.values()),stops=stops,features=features)
    validate_snapshot(data)
    out=json.dumps(data,ensure_ascii=False,separators=(',',':'))
    print('Snapshot bytes:',len(out.encode()),flush=True)
    if len(out.encode())>30000000: raise ValueError('snapshot exceeds limit after display geometry simplification')
    path=pathlib.Path('stuttgart-netz.json'); tmp=path.with_suffix('.tmp');tmp.write_text(out,encoding='utf-8');tmp.replace(path)
    print(f'{len(routes)} routes, {len(stops)} stops, {len(features)} shapes')
