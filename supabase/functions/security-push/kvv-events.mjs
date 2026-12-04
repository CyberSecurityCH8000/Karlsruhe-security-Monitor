// Shared, side-effect-free preparation for a separate KVV category.
// No subscription storage, timers, notifications, GPS or delay estimates here.
const ROOT = 'https://cybersecuritych8000.github.io/Karlsruhe-security-Monitor/';
const HOSTS = new Set(['www.kvv.de', 'www.vbk.info', 'www.avg.info']);
const MAX_AGE = 60 * 60 * 1000;
const clean = value => value.replace(/\s+/gu, ' ').trim();
function text(value, max, empty = false) {
  if (typeof value !== 'string' || value.length > max || (!empty && !clean(value)))
    throw new Error('Invalid KVV text');
  return clean(value);
}
function timestamp(value, now) {
  if (typeof value !== 'string' || !/T.*(?:Z|[+-]\d\d:\d\d)$/.test(value))
    throw new Error('Missing KVV retrieval time');
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed) || parsed > now + 60000 || now - parsed > MAX_AGE)
    throw new Error('Stale or future KVV retrieval time');
  return parsed;
}
function identity(value) {
  const url = new URL(value);
  if (url.protocol !== 'https:' || !HOSTS.has(url.hostname) || url.username || url.password || url.port ||
      url.pathname !== '/fahrplan/verkehrsmeldungen.html') throw new Error('Invalid KVV source URL');
  const detail = url.searchParams.get('tx_ixkvvticker_list[detailID]');
  if (!/^(?:Nettro_CMS_)?\d{1,12}(?:_KVV_ICSKVV)?$/.test(detail || '')) throw new Error('Missing KVV source ID');
  // Only KVV/VBK share an ID namespace. Different AVG IDs are NOT guessed together.
  return (url.hostname === 'www.avg.info' ? 'avg:' : 'kvv:') + detail.replace('Nettro_CMS_', '');
}
async function hash(value) {
  const data = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(value)));
  return [...new Uint8Array(data)].map(x => x.toString(16).padStart(2, '0')).join('');
}
export function inKvvWindow(now) {
  const hour = Number(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Berlin', hour: '2-digit', hourCycle: 'h23'
  }).format(new Date(now)));
  return hour >= 6 && hour < 22;
}
export async function inspectKvvFeed(feed, status, now = Date.now()) {
  if (!Number.isFinite(now) || feed?.schemaVersion !== 1 || !Array.isArray(feed.items) ||
      feed.items.length > 500 || !Array.isArray(feed.detailErrors) || feed.detailErrors.length ||
      status?.ok !== true || status.partial !== false || !Array.isArray(status.errors) || status.errors.length)
    throw new Error('Incomplete KVV source check');
  const retrieved = timestamp(feed.retrievedAt, now);
  timestamp(status.checkedAt, now);
  const succeeded = timestamp(status.lastSuccessfulAt, now);
  if (Math.abs(succeeded - retrieved) > 60000) throw new Error('KVV source status/feed mismatch');
  const records = new Map();
  for (const item of feed.items) {
    if (!item || typeof item !== 'object' || item.archivedAt || item.positionType !== 'none')
      throw new Error('Invalid active KVV item');
    const key = identity(text(item.url, 2000));
    timestamp(item.retrievedAt, now);
    if (Date.parse(item.retrievedAt) > retrieved + 60000) throw new Error('KVV item from a newer snapshot');
    const title = text(item.title, 1000);
    const body = text(item.text, 50000);
    const validity = text(item.validityText, 10000);
    if (!Array.isArray(item.lines) || item.lines.length > 100) throw new Error('Invalid KVV lines');
    const lines = [...new Set(item.lines.map(x => text(x, 32)))].sort();
    // The operator's list window is not a confirmed operational start/end.
    // Exclude it and the operator navigation chrome from change detection.
    const window = item.listWindowText == null ? '' : text(item.listWindowText, 1000, true);
    const factBody = clean(body.replace(window || /$^/, '').replace(/^Verkehrsmeldungen (?:KVV|VBK|AVG) Fahrplan Verkehrsmeldungen\s*/u, '')
      .replace(/\s*Zurück zur Übersicht$/u, ''));
    const fingerprint = await hash({title, text: factBody, lines, validity});
    const waldstadt = lines.some(x => /^(?:4|31|(?:SEV\s*)?14(?:X|N)?|(?:SEV\s*)?15)$/i.test(x)) ||
      /\bWaldstadt\b/iu.test(title + ' ' + factBody);
    const record = {key, fingerprint, title, lines, validity, url: item.url, waldstadt};
    if (records.has(key) && records.get(key).fingerprint !== fingerprint)
      throw new Error('Conflicting duplicate KVV original');
    records.set(key, record);
  }
  return {retrievedAt: feed.retrievedAt, ageSeconds: Math.max(0, Math.round((now - retrieved) / 1000)),
    sourceTime: feed.sourceTime ?? null, records: [...records.values()],
    coverage: typeof feed.coverage === 'string' ? feed.coverage : 'KVV/VBK/AVG: geprüfte Originalmeldungen',
    license: typeof feed.license === 'string' ? feed.license : 'Unbekannt; keine pauschale Weiterverwendungslizenz',
    gaps: ['Keine Fahrzeugpositionen oder gemessenen Verspätungen.',
      'Unterschiedliche AVG-/KVV-Original-IDs nicht semantisch zusammengeführt.',
      'Verschwinden aus dem Index oder Ablauf eines Listenfensters ist keine Entwarnung.']};
}
export function planKvvChanges(snapshot, baseline, scope = 'waldstadt', now = Date.now()) {
  if (!['waldstadt', 'alle'].includes(scope)) throw new Error('Invalid KVV scope');
  if (!snapshot || !Array.isArray(snapshot.records)) throw new Error('Invalid KVV snapshot');
  if (baseline !== null && (typeof baseline !== 'object' || Array.isArray(baseline) ||
      Object.keys(baseline).length > 1000 || Object.entries(baseline).some(([k, v]) =>
        !/^(?:avg|kvv):\d{1,12}(?:_KVV_ICSKVV)?$/.test(k) || !/^[a-f0-9]{64}$/.test(v))))
    throw new Error('Invalid KVV baseline');
  const current = Object.fromEntries(snapshot.records.map(x => [x.key, x.fingerprint]));
  const initialize = baseline === null;
  const windowOpen = inKvvWindow(now);
  const changes = initialize || !windowOpen ? [] : snapshot.records
    .filter(x => (scope === 'alle' || x.waldstadt) && baseline[x.key] !== x.fingerprint)
    .map(x => ({...x, change: Object.hasOwn(baseline, x.key) ? 'changed' : 'new'}));
  // A caller must persist delivered fingerprints individually AFTER successful sends.
  // No returned baseline advances pending events during quiet hours or failed sends.
  return {initialize, windowOpen, changes, initialBaseline: initialize ? current : null};
}
export async function loadKvvSnapshot(fetcher = fetch, now = Date.now()) {
  const load = async path => {
    const response = await fetcher(ROOT + path, {signal: AbortSignal.timeout(10000), cache: 'no-store', redirect: 'error'});
    if (!response.ok) throw new Error('KVV public snapshot unavailable');
    const raw = await response.text();
    if (raw.length > 2 * 1024 * 1024) throw new Error('KVV snapshot too large');
    return JSON.parse(raw);
  };
  const [feed, status] = await Promise.all([load('kvv-notices.json'), load('kvv-source-status.json')]);
  return inspectKvvFeed(feed, status, now);
}
export async function checkKvvReadiness(fetcher = fetch, now = Date.now()) {
  const snapshot = await loadKvvSnapshot(fetcher, now);
  const plan = planKvvChanges(snapshot, null, 'waldstadt', now);
  return {mode: 'dry-run', subscribed: false, sent: 0, storageWrites: 0,
    retrievedAt: snapshot.retrievedAt, sourceTime: snapshot.sourceTime, ageSeconds: snapshot.ageSeconds,
    checkedOriginals: snapshot.records.length, waldstadtOriginals: snapshot.records.filter(x => x.waldstadt).length,
    initialNotifications: plan.changes.length, windowOpen: plan.windowOpen,
    coverage: snapshot.coverage, license: snapshot.license, gaps: snapshot.gaps};
}
