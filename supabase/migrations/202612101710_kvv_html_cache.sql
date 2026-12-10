-- One bounded operator request per minute, in the existing transit cron.
-- No new cron, public write grant, secret, or push channel.
CREATE SCHEMA soc_kvv_private;
REVOKE ALL ON SCHEMA soc_kvv_private FROM PUBLIC;
CREATE TABLE soc_kvv_private.state (
 id integer PRIMARY KEY CHECK(id=1), request_id bigint,
 last_requested timestamptz, retry_after timestamptz, last_error text
);
INSERT INTO soc_kvv_private.state(id) VALUES(1);

CREATE FUNCTION soc_kvv_private.clock(value text) RETURNS timestamptz
LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $$
DECLARE candidate timestamptz; answer timestamptz; n integer:=0; offset_minutes integer;
BEGIN
 IF value !~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$' THEN RAISE EXCEPTION 'Invalid EFA local clock'; END IF;
 FOREACH offset_minutes IN ARRAY ARRAY[60,120] LOOP
  candidate:=(value::timestamp AT TIME ZONE 'UTC')-make_interval(mins=>offset_minutes);
  IF to_char(candidate AT TIME ZONE 'Europe/Berlin','YYYY-MM-DD"T"HH24:MI:SS')=value THEN n:=n+1;answer:=candidate; END IF;
 END LOOP;
 IF n<>1 THEN RAISE EXCEPTION 'Ambiguous or nonexistent EFA local clock'; END IF;
 RETURN answer;
END $$;

CREATE FUNCTION soc_kvv_private.attr(header text,field text) RETURNS text
LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $$
DECLARE values_found text[]; n integer; value text;
BEGIN
 IF field !~ '^[a-z-]+$' THEN RAISE EXCEPTION 'Invalid field'; END IF;
 SELECT count(*),min(m[1]) INTO n,value FROM regexp_matches(header,' data-'||field||'="([^"]*)"','g') m;
 IF n<>1 THEN RAISE EXCEPTION 'Missing/duplicate EFA field %',field; END IF;
 RETURN value;
END $$;

CREATE FUNCTION soc_kvv_private.parse(body text,retrieved timestamptz,source_url text) RETURNS jsonb
LANGUAGE plpgsql SET search_path=pg_catalog,extensions AS $$
DECLARE pieces text[]; segment text; header text; day text; current_text text; planned_text text;
 source_clock timestamptz; row_clock timestamptz; planned timestamptz; expected timestamptz;
 line text; direction text; platform text; realtime_id text; encoded text; parts text[];
 status text; delay integer; item jsonb; items jsonb:='[]'; ids text[]:='{}'; identifier text;
 label_match text[]; direction_match text[]; i integer;
BEGIN
 IF body IS NULL OR length(body)>2000000 OR retrieved IS NULL THEN RAISE EXCEPTION 'Invalid EFA response size'; END IF;
 pieces:=regexp_split_to_array(body,'<div class="[^"]*std3_departure-line[^"]*"');
 IF cardinality(pieces)<2 OR cardinality(pieces)>201 THEN RAISE EXCEPTION 'Invalid EFA row count'; END IF;
 FOR i IN 2..cardinality(pieces) LOOP
  segment:=pieces[i];header:=split_part(segment,'>',1);
  IF soc_kvv_private.attr(header,'stop')<>'7000408' THEN RAISE EXCEPTION 'Unexpected EFA station'; END IF;
  row_clock:=soc_kvv_private.clock(soc_kvv_private.attr(header,'server-now'));
  IF source_clock IS NOT NULL AND source_clock<>row_clock THEN RAISE EXCEPTION 'Mixed EFA source clocks'; END IF;
  source_clock:=row_clock;
  IF retrieved-source_clock NOT BETWEEN interval '-60 seconds' AND interval '180 seconds' THEN RAISE EXCEPTION 'Stale EFA source clock'; END IF;
  day:=soc_kvv_private.attr(header,'date');
  IF day !~ '^\d{8}$' THEN RAISE EXCEPTION 'Invalid departure day'; END IF;
  planned_text:=substring(segment FROM '<div class="std3_dm-time std3_dm-result-row">(\d{2}:\d{2})</div>');
  planned:=soc_kvv_private.clock(substring(day,1,4)||'-'||substring(day,5,2)||'-'||substring(day,7,2)||'T'||planned_text||':00');
  IF planned IS NULL OR planned NOT BETWEEN source_clock-interval '30 minutes' AND source_clock+interval '24 hours' THEN RAISE EXCEPTION 'Invalid planned departure'; END IF;
  label_match:=regexp_match(segment,'<span class="std3_mot-label"><span class="std3_sr-only">[^<]*</span>([^<]+)</span>');
  direction_match:=regexp_match(segment,'</a>([^<]+)<span class="std3_secFont">([^<]+)</span>');
  line:=btrim(label_match[1]);direction:=btrim(direction_match[1]);platform:=btrim(direction_match[2]);
  IF coalesce(length(line),0) NOT BETWEEN 1 AND 40 OR coalesce(length(direction),0) NOT BETWEEN 1 AND 150 OR coalesce(length(platform),0) NOT BETWEEN 1 AND 80 OR line||direction||platform ~ '[&<>]' THEN RAISE EXCEPTION 'Unsupported EFA text/identity'; END IF;
  realtime_id:=soc_kvv_private.attr(header,'realtime-id');
  IF length(realtime_id) NOT BETWEEN 1 AND 200 THEN RAISE EXCEPTION 'Invalid realtime identity'; END IF;
  current_text:=btrim(regexp_replace(substring(segment FROM '<div class="std3_dm-time std3_dm-result-row std3_realtime-column"[^>]*>(.*?)</div>'),'<[^>]+>','','g'));
  IF current_text IS NULL THEN RAISE EXCEPTION 'Missing EFA forecast cell'; END IF;
  expected:=NULL;delay:=NULL;status:='scheduled-only';
  IF lower(current_text)='fällt aus' THEN
   IF position('std3_cancelled' in segment)=0 OR soc_kvv_private.attr(header,'rtime')<>'NaNNaN' THEN RAISE EXCEPTION 'Cancellation mismatch'; END IF;
   status:='cancelled';
  ELSIF current_text<>'' THEN
   IF current_text !~ '^\d{2}:\d{2}$' THEN RAISE EXCEPTION 'Invalid EFA forecast'; END IF;
   encoded:=soc_kvv_private.attr(header,'rtime');parts:=regexp_match(encoded,'^(\d{8})(\d{1,2})\.00(\d{0,2})\.00$');
   IF parts IS NULL OR parts[2]::int<>substring(current_text,1,2)::int OR coalesce(nullif(parts[3],''),'0')::int<>substring(current_text,4,2)::int THEN RAISE EXCEPTION 'Forecast encoding mismatch'; END IF;
   expected:=soc_kvv_private.clock(substring(parts[1],1,4)||'-'||substring(parts[1],5,2)||'-'||substring(parts[1],7,2)||'T'||current_text||':00');
   delay:=extract(epoch FROM expected-planned)::integer/60;
   IF delay NOT BETWEEN -10 AND 180 THEN RAISE EXCEPTION 'Implausible EFA delay'; END IF;
   status:='prediction';
  END IF;
  identifier:=encode(extensions.digest('7000408|'||realtime_id||'|'||to_char(planned AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS".000Z"'),'sha256'),'hex');
  IF identifier=ANY(ids) THEN RAISE EXCEPTION 'Duplicate EFA departure'; END IF;ids:=array_append(ids,identifier);
  item:=jsonb_build_object('id',identifier,'line',line,'direction',direction,'platform',platform,'plannedAt',planned,'expectedAt',expected,'delayMinutes',delay,'status',status,'positionType','none');items:=items||jsonb_build_array(item);
 END LOOP;
 SELECT jsonb_agg(x ORDER BY x->>'plannedAt') INTO items FROM jsonb_array_elements(items) x;
 RETURN jsonb_build_object('schemaVersion',1,'stopId','7000408','stopName','Waldstadt Zentrum','sourceTime',source_clock,'retrievedAt',retrieved,'source',source_url,'gps',false,'items',items,
 'license','Originalquelle KVV/EFA; keine pauschale freie Lizenz festgestellt.',
 'scope','Nur angezeigter Abfahrtshorizont Waldstadt Zentrum. Unabhängiger Serverabruf jede Minute; keine vollständige Linie-4- oder Karlsruhe-Abdeckung.',
 'gaps',jsonb_build_array('Nach drei Minuten keine aktuellen Prognosen ableiten. Fehlgeschlagene Abrufe behalten die letzte echte Quellenzeit.','Prognose ist keine GPS-Position. Fehlende Prognose ist kein Nachweis von Pünktlichkeit.','Ursache, Alternativen und vollständige Linienabdeckung gegebenenfalls unbekannt.'));
END $$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA soc_kvv_private FROM PUBLIC;
