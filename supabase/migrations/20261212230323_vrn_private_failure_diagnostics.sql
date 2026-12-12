-- Private transport diagnostics only; no rights, source clocks, parser or retry policy changes.
DO $guard$ BEGIN IF pg_get_functiondef('soc_vrn_private.tick()'::regprocedure) IS DISTINCT FROM $expected$CREATE OR REPLACE FUNCTION soc_vrn_private.tick()
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'public', 'soc_vrn_private', 'net'
AS $function$
DECLARE s record; r record; j jsonb; rows_json jsonb; resp_date timestamptz; req bigint; v_now timestamptz:=clock_timestamp(); matched_count integer; raw_count integer;
BEGIN
 IF NOT pg_try_advisory_xact_lock(612082617) THEN RETURN; END IF;
 FOR s IN SELECT * FROM soc_vrn_private.stops WHERE request_id IS NOT NULL LOOP
  SELECT id,status_code,content,created,headers,timed_out,error_msg INTO r FROM net._http_response WHERE id=s.request_id;
  IF NOT FOUND THEN
   IF v_now-s.last_requested>interval '120 seconds' THEN
    UPDATE public.soc_vrn_boards SET checked_at=v_now,result='unavailable' WHERE id=s.id;
    UPDATE soc_vrn_private.stops SET request_id=NULL,retry_after=v_now+interval '2 minutes' WHERE id=s.id;
   END IF;
   CONTINUE;
  END IF;
  BEGIN
   IF r.status_code IS DISTINCT FROM 200 OR r.timed_out OR r.error_msg IS NOT NULL OR r.created<v_now-interval '180 seconds' OR length(r.content)>1500000 THEN RAISE EXCEPTION 'Invalid VRN response'; END IF;
   j:=r.content::jsonb;
   IF jsonb_typeof(j->'locations') IS DISTINCT FROM 'array' OR jsonb_typeof(j->'stopEvents') IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid VRN schema'; END IF;
   IF NOT EXISTS(SELECT 1 FROM jsonb_array_elements(j->'locations') x WHERE x->>'id'=s.id AND x->>'type'='stop') THEN RAISE EXCEPTION 'Unmatched station'; END IF;
   raw_count:=jsonb_array_length(j->'stopEvents');
   IF raw_count>300 THEN RAISE EXCEPTION 'Too many VRN rows'; END IF;
   resp_date:=NULL;
   BEGIN resp_date:=coalesce(r.headers->>'date',r.headers->>'Date')::timestamptz; EXCEPTION WHEN OTHERS THEN resp_date:=NULL; END;
   IF resp_date IS NOT NULL AND abs(extract(epoch FROM (resp_date-r.created)))>180 THEN RAISE EXCEPTION 'HTTP date mismatch'; END IF;
   WITH source_rows AS (
    SELECT e,
      (e->>'departureTimePlanned')::timestamptz AS planned,
      CASE WHEN (e->>'departureTimeEstimated') ~ 'T.*(Z|[+-][0-9]{2}:[0-9]{2})$' AND (e->>'isRealtimeControlled'='true' OR e->'realtimeStatus' ? 'MONITORED') THEN (e->>'departureTimeEstimated')::timestamptz END AS est,
      coalesce(e->>'isCancelled'='true',false) OR coalesce(e->'properties'->>'isCancelled'='true',false) OR coalesce(e->'realtimeStatus' ? 'CANCELLED',false) AS cancelled,
      left(coalesce(nullif(e->'transportation'->>'number',''),nullif(e->'transportation'->>'name',''),''),160) AS line,
      left(coalesce(e->'transportation'->'destination'->>'name',''),200) AS dest,
      lower(coalesce(e->'transportation'->'product'->>'name','')) AS product,
      left(coalesce(e->'location'->'properties'->>'platformName',e->'location'->>'disassembledName',''),100) AS platform
    FROM jsonb_array_elements(j->'stopEvents') e
    WHERE (e->'location'->'parent'->>'id'=s.id OR e->'location'->>'id'=s.id OR left(e->'location'->>'id',length(s.id)+1)=s.id||':')
      AND (e->>'departureTimePlanned') ~ 'T.*(Z|[+-][0-9]{2}:[0-9]{2})$'
   ), filtered AS (
    SELECT * FROM source_rows WHERE planned BETWEEN r.created-interval '2 hours' AND r.created+interval '24 hours' AND line<>'' AND dest<>''
   )
   SELECT count(*),coalesce(jsonb_agg(jsonb_build_object(
      'line',line,'dest',dest,'kind',CASE WHEN product ~ 'straßenbahn|tram|stadtbahn' THEN 'tram' WHEN product ~ 'bus|ersatzverkehr' THEN 'bus' WHEN product ~ 'zug|s-bahn|r-bahn|regional|fernverkehr|eisenbahn' OR line ~* '^(ICE|IC|EC|RE|RB|S[[:space:]]*[0-9]|RJ|TGV|FLX|MEX|IRE)' THEN 'rail' ELSE 'other' END,
      'planned',floor(extract(epoch FROM planned)*1000),
      'expected',CASE WHEN NOT cancelled AND est BETWEEN planned-interval '15 minutes' AND planned+interval '6 hours' THEN floor(extract(epoch FROM est)*1000) ELSE NULL END,
      'cancelled',cancelled,'platform',platform) ORDER BY planned),'[]'::jsonb)
   INTO matched_count,rows_json FROM filtered;
   IF raw_count>0 AND matched_count=0 THEN RAISE EXCEPTION 'No valid station rows'; END IF;
   UPDATE public.soc_vrn_boards SET checked_at=v_now,retrieved_at=r.created,http_date=resp_date,result='ok',
    payload=jsonb_build_object('id',s.id,'name',s.name,'at',floor(extract(epoch FROM r.created)*1000),'rows',rows_json)
    WHERE id=s.id AND (retrieved_at IS NULL OR retrieved_at<r.created);
   UPDATE soc_vrn_private.stops SET request_id=NULL,retry_after=NULL WHERE id=s.id;
  EXCEPTION WHEN OTHERS THEN
   UPDATE public.soc_vrn_boards SET checked_at=v_now,result='unavailable' WHERE id=s.id;
   UPDATE soc_vrn_private.stops SET request_id=NULL,retry_after=v_now+CASE WHEN r.status_code=429 THEN interval '5 minutes' ELSE interval '1 minute' END WHERE id=s.id;
  END;
 END LOOP;
 FOR s IN SELECT * FROM soc_vrn_private.stops WHERE request_id IS NULL AND (retry_after IS NULL OR retry_after<=v_now) AND (last_requested IS NULL OR last_requested<=v_now-make_interval(secs=>greatest(interval_seconds-5,1))) ORDER BY interval_seconds,last_requested NULLS FIRST LIMIT 7 LOOP
  BEGIN
   req:=net.http_get(url:='https://trias.vrn.de/vrn/XML_DM_REQUEST',params:=jsonb_build_object('commonMacro','dm','outputFormat','RapidJSON','name_dm',s.id,'type_dm','any','useRealtime','1','locationServerActive','1','mode','direct','useAllStops','1','lsShowTrainsExplicit','1','useProxFootSearch','0','coordOutputFormat','WGS84[dd.ddddd]'),timeout_milliseconds:=15000);
   UPDATE soc_vrn_private.stops SET request_id=req,last_requested=v_now WHERE id=s.id;
  EXCEPTION WHEN OTHERS THEN
   UPDATE public.soc_vrn_boards SET checked_at=v_now,result='unavailable' WHERE id=s.id;
   UPDATE soc_vrn_private.stops SET retry_after=v_now+interval '2 minutes' WHERE id=s.id;
  END;
 END LOOP;
END $function$
$expected$ THEN RAISE EXCEPTION 'Concurrent VRN function change; review latest code'; END IF; END $guard$;
ALTER TABLE soc_vrn_private.stops ADD COLUMN last_error text, ADD COLUMN last_http_status integer;
CREATE OR REPLACE FUNCTION soc_vrn_private.tick()
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'public', 'soc_vrn_private', 'net'
AS $function$
DECLARE s record; r record; j jsonb; rows_json jsonb; resp_date timestamptz; req bigint; v_now timestamptz:=clock_timestamp(); matched_count integer; raw_count integer;
BEGIN
 IF NOT pg_try_advisory_xact_lock(612082617) THEN RETURN; END IF;
 FOR s IN SELECT * FROM soc_vrn_private.stops WHERE request_id IS NOT NULL LOOP
  SELECT id,status_code,content,created,headers,timed_out,error_msg INTO r FROM net._http_response WHERE id=s.request_id;
  IF NOT FOUND THEN
   IF v_now-s.last_requested>interval '120 seconds' THEN
    UPDATE public.soc_vrn_boards SET checked_at=v_now,result='unavailable' WHERE id=s.id;
    UPDATE soc_vrn_private.stops SET request_id=NULL,retry_after=v_now+interval '2 minutes',last_error='response_missing_after_120s',last_http_status=NULL WHERE id=s.id;
   END IF;
   CONTINUE;
  END IF;
  BEGIN
   IF r.status_code IS DISTINCT FROM 200 OR r.timed_out OR r.error_msg IS NOT NULL OR r.created<v_now-interval '180 seconds' OR length(r.content)>1500000 THEN RAISE EXCEPTION 'Invalid VRN response'; END IF;
   j:=r.content::jsonb;
   IF jsonb_typeof(j->'locations') IS DISTINCT FROM 'array' OR jsonb_typeof(j->'stopEvents') IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid VRN schema'; END IF;
   IF NOT EXISTS(SELECT 1 FROM jsonb_array_elements(j->'locations') x WHERE x->>'id'=s.id AND x->>'type'='stop') THEN RAISE EXCEPTION 'Unmatched station'; END IF;
   raw_count:=jsonb_array_length(j->'stopEvents');
   IF raw_count>300 THEN RAISE EXCEPTION 'Too many VRN rows'; END IF;
   resp_date:=NULL;
   BEGIN resp_date:=coalesce(r.headers->>'date',r.headers->>'Date')::timestamptz; EXCEPTION WHEN OTHERS THEN resp_date:=NULL; END;
   IF resp_date IS NOT NULL AND abs(extract(epoch FROM (resp_date-r.created)))>180 THEN RAISE EXCEPTION 'HTTP date mismatch'; END IF;
   WITH source_rows AS (
    SELECT e,
      (e->>'departureTimePlanned')::timestamptz AS planned,
      CASE WHEN (e->>'departureTimeEstimated') ~ 'T.*(Z|[+-][0-9]{2}:[0-9]{2})$' AND (e->>'isRealtimeControlled'='true' OR e->'realtimeStatus' ? 'MONITORED') THEN (e->>'departureTimeEstimated')::timestamptz END AS est,
      coalesce(e->>'isCancelled'='true',false) OR coalesce(e->'properties'->>'isCancelled'='true',false) OR coalesce(e->'realtimeStatus' ? 'CANCELLED',false) AS cancelled,
      left(coalesce(nullif(e->'transportation'->>'number',''),nullif(e->'transportation'->>'name',''),''),160) AS line,
      left(coalesce(e->'transportation'->'destination'->>'name',''),200) AS dest,
      lower(coalesce(e->'transportation'->'product'->>'name','')) AS product,
      left(coalesce(e->'location'->'properties'->>'platformName',e->'location'->>'disassembledName',''),100) AS platform
    FROM jsonb_array_elements(j->'stopEvents') e
    WHERE (e->'location'->'parent'->>'id'=s.id OR e->'location'->>'id'=s.id OR left(e->'location'->>'id',length(s.id)+1)=s.id||':')
      AND (e->>'departureTimePlanned') ~ 'T.*(Z|[+-][0-9]{2}:[0-9]{2})$'
   ), filtered AS (
    SELECT * FROM source_rows WHERE planned BETWEEN r.created-interval '2 hours' AND r.created+interval '24 hours' AND line<>'' AND dest<>''
   )
   SELECT count(*),coalesce(jsonb_agg(jsonb_build_object(
      'line',line,'dest',dest,'kind',CASE WHEN product ~ 'straßenbahn|tram|stadtbahn' THEN 'tram' WHEN product ~ 'bus|ersatzverkehr' THEN 'bus' WHEN product ~ 'zug|s-bahn|r-bahn|regional|fernverkehr|eisenbahn' OR line ~* '^(ICE|IC|EC|RE|RB|S[[:space:]]*[0-9]|RJ|TGV|FLX|MEX|IRE)' THEN 'rail' ELSE 'other' END,
      'planned',floor(extract(epoch FROM planned)*1000),
      'expected',CASE WHEN NOT cancelled AND est BETWEEN planned-interval '15 minutes' AND planned+interval '6 hours' THEN floor(extract(epoch FROM est)*1000) ELSE NULL END,
      'cancelled',cancelled,'platform',platform) ORDER BY planned),'[]'::jsonb)
   INTO matched_count,rows_json FROM filtered;
   IF raw_count>0 AND matched_count=0 THEN RAISE EXCEPTION 'No valid station rows'; END IF;
   UPDATE public.soc_vrn_boards SET checked_at=v_now,retrieved_at=r.created,http_date=resp_date,result='ok',
    payload=jsonb_build_object('id',s.id,'name',s.name,'at',floor(extract(epoch FROM r.created)*1000),'rows',rows_json)
    WHERE id=s.id AND (retrieved_at IS NULL OR retrieved_at<r.created);
   UPDATE soc_vrn_private.stops SET request_id=NULL,retry_after=NULL,last_error=NULL,last_http_status=r.status_code WHERE id=s.id;
  EXCEPTION WHEN OTHERS THEN
   UPDATE public.soc_vrn_boards SET checked_at=v_now,result='unavailable' WHERE id=s.id;
   UPDATE soc_vrn_private.stops SET request_id=NULL,retry_after=v_now+CASE WHEN r.status_code=429 THEN interval '5 minutes' ELSE interval '1 minute' END,last_http_status=r.status_code,last_error=SQLSTATE||':'||CASE WHEN SQLERRM IN ('Invalid VRN response','Invalid VRN schema','Unmatched station','Too many VRN rows','HTTP date mismatch','No valid station rows') THEN SQLERRM ELSE 'VRN response processing failure' END WHERE id=s.id;
  END;
 END LOOP;
 FOR s IN SELECT * FROM soc_vrn_private.stops WHERE request_id IS NULL AND (retry_after IS NULL OR retry_after<=v_now) AND (last_requested IS NULL OR last_requested<=v_now-make_interval(secs=>greatest(interval_seconds-5,1))) ORDER BY interval_seconds,last_requested NULLS FIRST LIMIT 7 LOOP
  BEGIN
   req:=net.http_get(url:='https://trias.vrn.de/vrn/XML_DM_REQUEST',params:=jsonb_build_object('commonMacro','dm','outputFormat','RapidJSON','name_dm',s.id,'type_dm','any','useRealtime','1','locationServerActive','1','mode','direct','useAllStops','1','lsShowTrainsExplicit','1','useProxFootSearch','0','coordOutputFormat','WGS84[dd.ddddd]'),timeout_milliseconds:=15000);
   UPDATE soc_vrn_private.stops SET request_id=req,last_requested=v_now WHERE id=s.id;
  EXCEPTION WHEN OTHERS THEN
   UPDATE public.soc_vrn_boards SET checked_at=v_now,result='unavailable' WHERE id=s.id;
   UPDATE soc_vrn_private.stops SET retry_after=v_now+interval '2 minutes',last_error=SQLSTATE||':request_failed',last_http_status=NULL WHERE id=s.id;
  END;
 END LOOP;
END $function$
;
