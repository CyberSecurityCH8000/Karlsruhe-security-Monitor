"""Publish a verified GTFS-DE ServiceAlerts snapshot; never renew stale data."""
import datetime as dt
import gzip
import hashlib
import json
import os
import re
from html import unescape
from pathlib import Path
from urllib.request import Request, urlopen

from google.transit import gtfs_realtime_pb2 as pb

URL = "https://realtime.gtfs.de/realtime-free.pb"
DOC = "https://www.gtfs.de/de/realtime/"
OUT = Path("traffic/national-alerts.json.gz")
STATUS = Path("traffic/national-source-status.json")
MODES = {0:"Tram", 1:"U-Bahn", 2:"Zug", 3:"Bus", 5:"Tram", 6:"Unbekannt", 7:"Unbekannt", 11:"Bus", 12:"Zug"}

def iso(timestamp):
    return dt.datetime.fromtimestamp(timestamp, dt.timezone.utc).isoformat().replace("+00:00", "Z")

def translation(value):
    candidates = [(t.language.lower(), t.text.strip()) for t in value.translation if t.text.strip()]
    return next((t for l,t in candidates if l.startswith("de")), next((t for l,t in candidates if not l), candidates[0][1] if candidates else ""))

def mode_for(n):
    if n in MODES: return MODES[n]
    if 100 <= n < 200 or 300 <= n < 400: return "Zug"
    if 200 <= n < 300 or 700 <= n < 800 or 800 <= n < 900: return "Bus"
    if 900 <= n < 1000: return "Tram"
    if 400 <= n < 500 or 500 <= n < 600: return "U-Bahn"
    return "Unbekannt"

def is_metadata_only(title, description):
    # GTFS-RT ServiceAlerts also carry attribution and vehicle amenities.
    # Exclude only recognised metadata; never infer that an unknown alert is safe.
    def plain(s):
        return ' '.join(unescape(re.sub(r'<[^>]*>', ' ', s)).casefold().split())
    title, description = plain(title), plain(description)
    text = title+' '+description
    if re.search(r'ausf[aä]ll|entf[aä]ll|sperr|st[oö]r|umleit|versp[aä]t|ersatzverkehr|unterbrech|defekt|nicht verf[uü]gbar|außer betrieb', text):
        return False
    def known(s):
        amenities = {'stufenloses fahrzeug','wlan','wc','klimaanlage',
            'niederflurfahrzeug','behindertengerecht','kleinbus',
            'niederflurwagen','niederflurabteil','niederflur-busg',
            'niederflurfahrzeug / rollstuhlgeeignet',
            'niederflurfahrzeug, soweit verfügbar','fahrzeug behindertengerecht',
            'fahrradmitnahme reservierungspflichtig',
            'komfort check-in verfügbar - wenn möglich bitte einchecken',
            'fahrradreservierung unter 030 2970 oder in reisezentren + db agenturen',
            'deutschlandticket gültig (ohne mitnahmeregelung)','teilstrecke nur 2.kl.'}
        return not s or s in amenities or s.startswith('echtzeitdaten aufbereitet von gtfs.de') or all(part.strip() in amenities for part in s.split(',')) or bool(re.fullmatch(r'(?:linie [^:]+: )?(?:wlan verf[uü]gbar|klimaanlage|rollstuhlgeeignet|niederflur(?:bus)?(?:, f[uü]r rollstuhlfahrer geeignet)?|solobus|gelenkbus|stadtbahn|bus)', s))
    return known(title) and known(description)

def build(feed, now):
    if not feed.IsInitialized() or not feed.header.HasField("timestamp"):
        raise ValueError("Missing or invalid GTFS-RT header")
    stamp = feed.header.timestamp
    if not -60 <= now-stamp <= 900:
        raise ValueError(f"Stale/future GTFS-RT timestamp: {now-stamp:.0f}s")
    if feed.header.incrementality != pb.FeedHeader.FULL_DATASET:
        raise ValueError("Differential feed cannot replace full snapshot")
    items, seen = [], set()
    for entity in feed.entity:
        if not entity.HasField("alert") or entity.is_deleted: continue
        a = entity.alert
        if not entity.id or entity.id in seen: raise ValueError("Missing/duplicate alert ID")
        seen.add(entity.id)
        title, description = translation(a.header_text), translation(a.description_text)
        if not (title or description): continue
        if is_metadata_only(title, description): continue
        periods = [{"start":iso(p.start) if p.HasField("start") else None, "end":iso(p.end) if p.HasField("end") else None} for p in a.active_period]
        if any(p["start"] and p["end"] and p["start"]>p["end"] for p in periods):
            raise ValueError("Invalid alert period")
        modes = sorted({mode_for(s.route_type) for s in a.informed_entity if s.HasField("route_type")}) or ["Unbekannt"]
        items.append({"id":entity.id,"title":title or description,"description":description or title,
            "category":pb.Alert.Effect.Name(a.effect), "periods":periods,
            "validityNote":"Gültigkeitszeitraum laut Feed" if periods else "Keine strukturierte Gültigkeitszeit; Originaltext beachten",
            "url":translation(a.url) or DOC,"lines":[],"modes":modes,"stops":[],
            "sourceTime":iso(stamp),"retrievedAt":iso(now),
            "reviewNote":"Liniennamen und Haltestellenkoordinaten ohne aktuellen statischen Abgleich nicht belegt."})
    if not feed.entity:
        raise ValueError("Entire upstream feed is empty; refusing to replace snapshot")
    return {"schemaVersion":1,"retrievedAt":iso(now),"sourceTime":iso(stamp),"license":"CC BY-SA 4.0",
            "attribution":"GTFS.DE / teilnehmende Betreiber und DELFI","documentationUrl":DOC,
            "gps":False,"gaps":["Keine vollständige Betreiberabdeckung. Buslücken möglich.",
            "Liniennamen und Haltestellenpunkte derzeit ohne aktuellen statischen GTFS-Abgleich; keine geschätzten Positionen.",
            "Feed-Zeit ist keine individuelle Veröffentlichungszeit. Keine Entwarnung bei fehlenden Meldungen."],
            "items":items}

def main():
    req = Request(URL, headers={"User-Agent":"Karlsruhe-Security-Monitor/1.0", "Accept":"application/x-protobuf"})
    with urlopen(req, timeout=90) as response:
        raw = response.read(150_000_001)
    if not raw or len(raw)>150_000_000: raise ValueError("Invalid feed size")
    feed = pb.FeedMessage()
    feed.ParseFromString(raw)
    now = dt.datetime.now(dt.timezone.utc).timestamp()
    snapshot = build(feed, now)
    if OUT.exists():
        with gzip.open(OUT,"rt",encoding="utf-8") as f: previous=json.load(f)
        old=dt.datetime.fromisoformat(previous["sourceTime"].replace("Z","+00:00")).timestamp()
        if feed.header.timestamp < old: raise ValueError("Source timestamp regressed")
    data = json.dumps(snapshot,ensure_ascii=False,separators=(",",":")).encode()
    OUT.parent.mkdir(parents=True,exist_ok=True)
    tmp=OUT.with_suffix(".tmp")
    tmp.write_bytes(gzip.compress(data,mtime=0))
    os.replace(tmp,OUT)
    # This small, same-publication-group sidecar is for pg_net's JSON-only
    # watchdog. Its clocks come from the validated feed, never a heartbeat.
    status = {"schemaVersion":1,"sourceTime":snapshot["sourceTime"],
        "retrievedAt":snapshot["retrievedAt"],"items":len(snapshot["items"]),
        "sha256":hashlib.sha256(OUT.read_bytes()).hexdigest(),
        "snapshot":"traffic/national-alerts.json.gz",
        "verification":"decoded-gzip-at-publish; watchdog checks metadata only"}
    tmp_status = STATUS.with_suffix(".tmp")
    tmp_status.write_text(json.dumps(status,separators=(",",":")),encoding="utf-8")
    os.replace(tmp_status,STATUS)
    print(f"Verified source {snapshot['sourceTime']}; {len(snapshot['items'])} alerts")

if __name__=="__main__":
    main()
