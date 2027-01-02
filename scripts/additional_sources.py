"""Official source adapters; no inferred alert levels or local incident claims."""
import datetime as dt, json, math
from email.utils import parsedate_to_datetime
from urllib.parse import urlsplit
from xml.etree import ElementTree as ET
from html.parser import HTMLParser
CERT_FEEDS=(
 ('wid','https://wid.cert-bund.de/content/public/securityAdvisory/rss',100),
 ('buerger-cert','https://wid.cert-bund.de/content/public/buergercert/rss',30),
 ('bsi-bits','https://www.bsi.bund.de/SiteGlobals/Functions/RSSFeed/RSSNewsfeed/RSSNewsfeed_CSW.xml',30),
)

def collect_cert(fetch):
    rows=[];feeds=[];seen=set()
    for feed_id,url,limit in CERT_FEEDS:
        # Fail closed as one snapshot; the existing pipeline retains the entire last good file.
        try: parsed=cert(fetch(url))
        except Exception as exc: raise ValueError(f'{feed_id}: {type(exc).__name__}: {exc}') from exc
        stamp=dt.datetime.now(dt.timezone.utc).isoformat()
        selected=parsed['items'][:limit]
        feeds.append(dict(id=feed_id,url=url,sourceTime=parsed['sourceTime'],retrievedAt=stamp,items=len(selected)))
        for item in selected:
            key=(item['url'],item['title'],item['published'])
            if key in seen: continue
            seen.add(key);rows.append({**item,'feedId':feed_id})
    rows.sort(key=lambda x:x['published'],reverse=True)
    return dict(items=rows,feeds=feeds,sourceTime=max(x['sourceTime'] for x in feeds),scope='Drei amtliche RSS-Teilfeeds: CERT-Bund WID, BürgerCERT und BSI BITS; keine vollständige BSI-/Herstellerabdeckung oder lokalen Angriffsmeldungen. Bei einem Teilabruf-Fehler bleibt der gesamte letzte gültige Stand erhalten.')

def timestamp(value):
    try:
        d=dt.datetime.fromisoformat(value.replace('Z','+00:00'))
    except (ValueError,AttributeError):
        d=parsedate_to_datetime(value)
    if d.tzinfo is None: raise ValueError('Missing source timezone')
    if d>dt.datetime.now(dt.timezone.utc)+dt.timedelta(minutes=5): raise ValueError('Future source timestamp')
    return d.astimezone(dt.timezone.utc).isoformat()

def description_text(item):
    """Keep the source's short description as text, never executable markup."""
    description=item.find('description')
    if description is None: return ''
    raw=ET.tostring(description,encoding='unicode',method='html') if len(description) else description.text or ''
    class Text(HTMLParser):
        def __init__(self):
            super().__init__(convert_charrefs=True); self.parts=[]; self.hidden=0
        def handle_starttag(self,tag,attrs):
            if tag in ('script','style','iframe','object'): self.hidden+=1
            elif tag in ('p','br','div','li'): self.parts.append(' ')
        def handle_endtag(self,tag):
            if tag in ('script','style','iframe','object'): self.hidden=max(0,self.hidden-1)
            elif tag in ('p','div','li'): self.parts.append(' ')
        def handle_data(self,data):
            if not self.hidden: self.parts.append(data)
    parser=Text(); parser.feed(raw); parser.close()
    return ' '.join(''.join(parser.parts).split())[:2000]

def cert(raw):
    root=ET.fromstring(raw)
    channel=root.find('channel')
    if channel is None: raise ValueError('Expected RSS channel')
    rows=[]; seen=set()
    for item in channel.findall('item'):
        title=(item.findtext('title') or '').strip()
        url=(item.findtext('link') or '').strip()
        u=urlsplit(url)
        if not title or u.scheme!='https' or u.hostname not in ('wid.cert-bund.de','www.bsi.bund.de','bsi.bund.de') or u.username or u.password or u.port: continue
        try: published=timestamp(item.findtext('pubDate'))
        except (ValueError,TypeError,AttributeError): continue
        key=(url,title,published)
        if key in seen: continue
        row=dict(title=title[:1000],url=url,published=published)
        summary=description_text(item)
        if summary: row['summary']=summary
        seen.add(key);rows.append(row)
    if not rows: raise ValueError('No verified CERT-Bund RSS entries')
    rows.sort(key=lambda x:x['published'],reverse=True)
    return dict(items=rows[:100],sourceTime=rows[0]['published'],scope='CERT-Bund WID: veröffentlichte Schwachstellenhinweise, keine lokalen Angriffsmeldungen')

def water(raw):
    d=json.loads(raw)
    if not isinstance(d,dict): raise ValueError('Expected measurement object')
    value=d.get('value')
    if isinstance(value,bool) or not isinstance(value,(int,float)) or not math.isfinite(value) or not 0<=value<=2000: raise ValueError('Invalid water measurement')
    t=timestamp(d.get('timestamp'))
    age=(dt.datetime.now(dt.timezone.utc)-dt.datetime.fromisoformat(t)).total_seconds()
    if age>7200: raise ValueError('Measurement older than two hours')
    return dict(station='MAXAU',water='Rhein',value=value,unit='cm',sourceTime=t,scope='WSV ungeprüfter Rohmesswert; keine amtliche Hochwasserwarnung oder Entwarnung')

