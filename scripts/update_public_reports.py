import datetime as dt
import json, pathlib, re, urllib.request, html
from urllib.parse import urljoin, urlparse
from html.parser import HTMLParser
from xml.etree import ElementTree as ET
try:
    from fetch_retry import retry_transient
except ImportError:  # imported as scripts.<module>
    from scripts.fetch_retry import retry_transient

FETCH_CACHE={}
NOW=dt.datetime.now(dt.timezone.utc)
def get(url,*,refresh=False):
    if not refresh and url in FETCH_CACHE:return FETCH_CACHE[url]
    def fetch_once():
        req=urllib.request.Request(url,headers={"User-Agent":"KarlsruheSecurityMonitor/1.0 (+public-information-dashboard)","Accept":"text/html,application/rss+xml,application/xml", "Accept-Language":"de-DE,de;q=0.9", "Cache-Control":"no-cache"})
        with urllib.request.urlopen(req,timeout=18) as res:
            raw=res.read(16000001)
        if len(raw)>16000000:raise ValueError("Source exceeds bounded size")
        return raw
    raw=retry_transient(fetch_once,label='Public reports fetch')
    FETCH_CACHE[url]=raw
    return raw

get.fresh=lambda url:get(url,refresh=True)

class KVVParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.in_heading=False; self.parts=[]; self.headings=[]
    def handle_starttag(self,tag,attrs):
        if tag in ("h2","h3"):
            self.in_heading=True;self.parts=[]
    def handle_endtag(self,tag):
        if tag in ("h2","h3") and self.in_heading:
            title=" ".join("".join(self.parts).split())
            if title and title not in ("Aktuelle Verkehrsmeldungen","Verkehrsmeldungen","Detail","Ergebnisse filtern"):
                self.headings.append(title)
            self.in_heading=False
    def handle_data(self,data):
        if self.in_heading:self.parts.append(data)


class PolicePageParser(HTMLParser):
    """Extract article links even if the newsroom changes its link markup."""
    def __init__(self):
        super().__init__()
        self.href = None
        self.parts = []
        self.entries = []
    def handle_starttag(self, tag, attrs):
        if tag != "a": return
        href = dict(attrs).get("href", "")
        if re.search(r"/blaulicht/pm/110972/\d+", href):
            self.href = urljoin("https://www.presseportal.de", href)
            self.parts = []
    def handle_data(self, data):
        if self.href: self.parts.append(data)
    def handle_endtag(self, tag):
        if tag == "a" and self.href:
            title = " ".join("".join(self.parts).split())
            if title and len(title) > 15:
                self.entries.append({"category":"polizei","title":title[:260],"url":self.href,"published":None})
            self.href = None

def police_fallback():
    page = get("https://www.presseportal.de/blaulicht/nr/110972").decode("utf-8","replace")
    parser = PolicePageParser()
    parser.feed(page)
    # Newsroom article titles are also exposed in structured data on some page versions.
    for script in re.findall(r'<script[^>]*type=["\']application/ld\+json["\'][^>]*>(.*?)</script>', page, re.S | re.I):
        try: nodes = json.loads(html.unescape(script))
        except (ValueError, TypeError): continue
        def visit(node):
            if isinstance(node, list):
                for child in node: visit(child)
            elif isinstance(node, dict):
                url = node.get("url") or node.get("mainEntityOfPage")
                if isinstance(url, dict): url = url.get("@id")
                title = node.get("headline") or node.get("name")
                if isinstance(url,str) and isinstance(title,str) and re.search(r"presseportal\.de/blaulicht/pm/110972/\d+",url):
                    parser.entries.append({"category":"polizei","title":title[:260],"url":url,"published":node.get("datePublished")})
                for child in node.values():
                    if isinstance(child,(dict,list)): visit(child)
        visit(nodes)
    results = list({entry["url"]:entry for entry in parser.entries}.values())[:35]
    if not results: raise ValueError("No verified Karlsruhe police article links on newsroom page")
    from police_publication import enrich_newest
    try:
        previous = json.loads(pathlib.Path('public-reports.json').read_text(encoding='utf-8'))
    except (OSError, ValueError, TypeError):
        previous = {}
    return enrich_newest(results, get, NOW, previous=previous.get('items', []))

items=[];sources={}
try:
    root=ET.fromstring(get("https://www.presseportal.de/rss/blaulicht/nr/110972"))
    from email.utils import parsedate_to_datetime
    for entry in root.findall(".//item")[:35]:
        title=(entry.findtext("title") or "").strip()
        url=(entry.findtext("link") or "").strip()
        raw=entry.findtext("pubDate") or ""
        try: published=parsedate_to_datetime(raw).astimezone(dt.timezone.utc).isoformat()
        except Exception: published=None
        if title and url.startswith(("https://www.presseportal.de/","http://www.presseportal.de/")):
            items.append({"category":"polizei","title":title[:260],"url":url,"published":published})
    if not any(x["category"]=="polizei" for x in items):raise ValueError("RSS feed empty or changed")
    sources["polizei"]="ok"
except Exception as exc:
    print("Police RSS unavailable; trying newsroom fallback:",repr(exc))
    try:
        fallback=police_fallback()
        items.extend(fallback)
        sources["polizei"]="ok"
        print("Police newsroom fallback:",len(fallback),"articles; verified publication times:",sum(x.get('published') is not None for x in fallback))
    except Exception as fallback_exc:
        sources["polizei"]="error";print("Police newsroom fallback unavailable:",repr(fallback_exc))
try:
    # Reuse the validated official detail collector instead of heading-only cards.
    # It preserves original URLs, explicit publication clocks and failure state.
    from kvv import refresh as refresh_kvv
    if not refresh_kvv(get):
        raise ValueError("KVV detail refresh incomplete; preserve previous reports")
    notices=json.loads(pathlib.Path("kvv-notices.json").read_text(encoding="utf-8"))
    for notice in notices["items"]:
        items.append({"category":"verkehr","title":notice["title"],
                      "url":notice["url"],"published":notice.get("publicationAt"),
                      "text":notice.get("text"),"lines":notice.get("lines",[]),
                      "validityText":notice.get("validityText"),"links":notice.get("links",[])})
    sources["verkehr"]="ok"
except Exception as exc:
    sources["verkehr"]="error";print("KVV details unavailable:",repr(exc))
from report_snapshot import build_snapshot
previous_path=pathlib.Path("public-reports.json")
previous={}
if previous_path.exists():
    try: previous=json.loads(previous_path.read_text(encoding="utf-8"))
    except (ValueError,OSError,TypeError) as exc: print("Previous snapshot unavailable:",repr(exc))
snapshot=build_snapshot(items,sources,previous,NOW.isoformat())
tmp=previous_path.with_suffix('.json.tmp')
tmp.write_text(json.dumps(snapshot,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
tmp.replace(previous_path)
print("Published",len(snapshot["items"]),"reports; source status",snapshot["sources"])

if sources.get("verkehr") != "ok":raise SystemExit("KVV detail refresh failed; previous snapshot preserved")
