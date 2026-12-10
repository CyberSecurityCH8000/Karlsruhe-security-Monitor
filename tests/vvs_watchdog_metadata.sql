WITH base AS (SELECT '{"schemaVersion":1,"source":"VVS","snapshot":"stuttgart-netz.json","retrievedAt":"2026-12-10T23:05:59.618508+00:00","checkedServiceDate":"20261211","activeServiceCount":276,"activeTripCount":31290,"routes":702,"stops":9940,"features":5275,"sha256":"1614255184fcbf2174627318ff44b828b4c070f75d17d1a81dac961e5d6691e5","verification":"validated-service-date-and-snapshot-at-publish; watchdog-checks-metadata-only"}'::jsonb AS data), cases(label,d,expected) AS (
 SELECT 'valid',data,true FROM base UNION ALL
 SELECT 'previous-day',jsonb_set(data,'{checkedServiceDate}','"20261210"'::jsonb),false FROM base UNION ALL
 SELECT 'expired',jsonb_set(data,'{retrievedAt}',to_jsonb(('2026-12-10T23:13:00Z'::timestamptz-interval '23 hours')::text)),false FROM base UNION ALL
 SELECT 'future',jsonb_set(data,'{retrievedAt}',to_jsonb(('2026-12-10T23:13:00Z'::timestamptz+interval '2 minutes')::text)),false FROM base UNION ALL
 SELECT 'missing-hash',data-'sha256',false FROM base UNION ALL
 SELECT 'zero-active',jsonb_set(data,'{activeTripCount}','0'::jsonb),false FROM base UNION ALL
 SELECT 'missing-source',data-'source',false FROM base
), results AS (SELECT label,expected,coalesce(
 (d->>'source')='VVS' AND (d->>'snapshot')='stuttgart-netz.json' AND (d->>'schemaVersion')='1'
 AND (d->>'checkedServiceDate')=to_char('2026-12-10T23:13:00Z'::timestamptz at time zone 'Europe/Berlin','YYYYMMDD')
 AND (d->>'retrievedAt')::timestamptz<='2026-12-10T23:13:00Z'::timestamptz+interval '1 minute'
 AND (d->>'retrievedAt')::timestamptz>'2026-12-10T23:13:00Z'::timestamptz-interval '23 hours'
 AND (d->>'sha256')~'^[0-9a-f]{64}$'
 AND NOT EXISTS(SELECT 1 FROM unnest(array['activeServiceCount','activeTripCount','routes','stops','features']) k
 WHERE jsonb_typeof(d->k) IS DISTINCT FROM 'number' OR coalesce((d->>k)::bigint,0)<=0),false) AS valid FROM cases)
SELECT label,valid,expected,valid=expected AS passed FROM results;