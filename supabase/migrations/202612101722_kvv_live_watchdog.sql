CREATE FUNCTION soc_kvv_private.fresh(p jsonb,checked timestamptz,retrieved timestamptz,state text,stamp timestamptz) RETURNS boolean
LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $$
BEGIN
 RETURN coalesce(state='ok' AND checked BETWEEN stamp-interval '180 seconds' AND stamp+interval '60 seconds'
  AND retrieved BETWEEN stamp-interval '180 seconds' AND stamp+interval '60 seconds' AND checked>=retrieved
  AND (p->>'retrievedAt')::timestamptz=retrieved
  AND (p->>'sourceTime')::timestamptz BETWEEN stamp-interval '180 seconds' AND stamp+interval '60 seconds'
  AND abs(extract(epoch FROM retrieved-(p->>'sourceTime')::timestamptz))<=180
  AND p->>'stopId'='7000408' AND p->>'schemaVersion'='1' AND p->'gps'='false'::jsonb
  AND p->>'source' LIKE 'https://projekte.kvv-efa.de/sl3-alone/XSLT_DM_REQUEST?%'
  AND p->>'source' ~ '[?&]nameInfo_dm=7000408(&|$)' AND p->>'source' ~ '[?&]useRealtime=1(&|$)'
  AND jsonb_typeof(p->'items')='array' AND jsonb_array_length(p->'items') BETWEEN 1 AND 200,false);
EXCEPTION WHEN OTHERS THEN RETURN false;
END $$;
REVOKE ALL ON FUNCTION soc_kvv_private.fresh(jsonb,timestamptz,timestamptz,text,timestamptz) FROM PUBLIC;
DO $migration$
DECLARE d text:=pg_get_functiondef('soc_watchdog.tick()'::regprocedure);
BEGIN
 IF md5(d)<>'1f09f15a4cb6f3edc08c9fa3c07eb43f' THEN RAISE EXCEPTION 'Watchdog changed; reread before migration'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.soc_vrn_boards WHERE id='kvv:7000408' AND soc_kvv_private.fresh(payload,checked_at,retrieved_at,result,clock_timestamp())) THEN RAISE EXCEPTION 'Independent KVV source not verified fresh'; END IF;
 d:=replace(d,E'       s:=d->''sources''->k;',E'       IF k=''kvv-departures'' THEN\n        IF NOT EXISTS(SELECT 1 FROM public.soc_vrn_boards WHERE id=''kvv:7000408'' AND soc_kvv_private.fresh(payload,checked_at,retrieved_at,result,clock_timestamp())) THEN errors:=array_append(errors,''kvv-live-cache''); END IF;\n        CONTINUE;\n       END IF;\n       s:=d->''sources''->k;');
 IF position('kvv-live-cache' in d)=0 THEN RAISE EXCEPTION 'Expected watchdog anchor absent'; END IF;
 EXECUTE d;
END;
$migration$;
