CREATE FUNCTION soc_kvv_private.tick() RETURNS void
LANGUAGE plpgsql SET search_path=pg_catalog,public,soc_kvv_private,net AS $$
DECLARE s record;r record;p jsonb;stamp timestamptz:=clock_timestamp();req bigint;
 url constant text:='https://projekte.kvv-efa.de/sl3-alone/XSLT_DM_REQUEST?coordOutputFormat=WGS84%5Bdd.ddddd%5D&includeCompleteStopSeq=1&itdLPxx_directRequest=1&language=de&mergeDep=1&mode=direct&nameInfo_dm=7000408&requestID=0&sessionID=0&std3_commonMacro=dm&std3_contractorMacro=&std3_suggestMacro=std3_suggest&type_dm=any&useRealtime=1';
BEGIN
 IF NOT pg_try_advisory_xact_lock(612104081) THEN RETURN; END IF;
 SELECT * INTO s FROM soc_kvv_private.state WHERE id=1;
 IF s.request_id IS NOT NULL THEN
  SELECT * INTO r FROM net._http_response WHERE id=s.request_id;
  IF NOT FOUND THEN
   IF stamp-s.last_requested>interval '120 seconds' THEN
    UPDATE public.soc_vrn_boards SET checked_at=stamp,result='unavailable' WHERE id='kvv:7000408';
    UPDATE soc_kvv_private.state SET request_id=NULL,retry_after=stamp+interval '2 minutes',last_error='Operator response missing after 120 seconds' WHERE id=1;
   END IF;
   RETURN;
  END IF;
  BEGIN
   IF r.status_code IS DISTINCT FROM 200 OR r.timed_out OR r.error_msg IS NOT NULL OR r.created<stamp-interval '180 seconds' OR length(r.content)>2000000 OR lower(coalesce(r.headers->>'content-type','')) NOT LIKE '%text/html%' THEN RAISE EXCEPTION 'Invalid KVV HTTP response'; END IF;
   p:=soc_kvv_private.parse(r.content,r.created,url);
   UPDATE public.soc_vrn_boards SET checked_at=stamp,retrieved_at=r.created,http_date=(p->>'sourceTime')::timestamptz,result='ok',payload=p
    WHERE id='kvv:7000408' AND (retrieved_at IS NULL OR retrieved_at<r.created) AND (payload->>'sourceTime' IS NULL OR (payload->>'sourceTime')::timestamptz<=(p->>'sourceTime')::timestamptz);
   IF NOT FOUND THEN RAISE EXCEPTION 'Older KVV source rejected'; END IF;
   UPDATE soc_kvv_private.state SET request_id=NULL,retry_after=NULL,last_error=NULL WHERE id=1;
  EXCEPTION WHEN OTHERS THEN
   UPDATE public.soc_vrn_boards SET checked_at=stamp,result='unavailable' WHERE id='kvv:7000408';
   UPDATE soc_kvv_private.state SET request_id=NULL,retry_after=stamp+CASE WHEN r.status_code=429 THEN interval '5 minutes' ELSE interval '1 minute' END,last_error=left(SQLERRM,200) WHERE id=1;
  END;
 END IF;
 SELECT * INTO s FROM soc_kvv_private.state WHERE id=1;
 IF s.request_id IS NULL AND (s.retry_after IS NULL OR s.retry_after<=stamp) AND (s.last_requested IS NULL OR s.last_requested<=stamp-interval '60 seconds') THEN
  BEGIN
   req:=net.http_get(url:=url,headers:='{"Cache-Control":"no-cache"}'::jsonb,timeout_milliseconds:=15000);
   UPDATE soc_kvv_private.state SET request_id=req,last_requested=stamp WHERE id=1;
  EXCEPTION WHEN OTHERS THEN
   UPDATE public.soc_vrn_boards SET checked_at=stamp,result='unavailable' WHERE id='kvv:7000408';
   UPDATE soc_kvv_private.state SET retry_after=stamp+interval '2 minutes',last_error='KVV request queue failed' WHERE id=1;
  END;
 END IF;
END $$;
REVOKE ALL ON FUNCTION soc_kvv_private.tick() FROM PUBLIC;
INSERT INTO public.soc_vrn_boards(id,name,result) VALUES('kvv:7000408','Waldstadt Zentrum','pending');
DO $$ BEGIN
 IF (SELECT command FROM cron.job WHERE jobid=3) IS DISTINCT FROM 'SELECT soc_vrn_private.tick();' OR md5(pg_get_functiondef('soc_vrn_private.tick()'::regprocedure))<>'efea03f306d52a3c2d151eb0cba0e83d' THEN RAISE EXCEPTION 'Existing transit cron changed; reread first'; END IF;
 PERFORM cron.alter_job(3,command:='SELECT soc_vrn_private.tick(); SELECT soc_kvv_private.tick();');
END $$;
