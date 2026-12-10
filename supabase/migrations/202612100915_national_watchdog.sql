DO $guard$ BEGIN
 IF pg_get_functiondef('soc_watchdog.tick()'::regprocedure) <> $oldtick$CREATE OR REPLACE FUNCTION soc_watchdog.tick()
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog'
AS $function$
declare p record; r record; d jsonb; s jsonb; k text; age interval; errors text[]; stamp timestamptz; t timestamptz; endpoint text; age_limit interval;
begin
 for p in select * from soc_watchdog.probes for update loop
  if p.request_id is not null then
   select * into r from net._http_response where id=p.request_id;
   if found then
    errors:=array[]::text[]; stamp:=null; t:=r.created;
    begin
     if r.status_code is distinct from 200 or coalesce(r.timed_out,false) or r.error_msg is not null then raise exception 'HTTP transport failure'; end if;
     d:=r.content::jsonb; stamp:=(d->>'checkedAt')::timestamptz;
     if stamp is null or stamp>t+interval '5 minutes' then raise exception 'Invalid check timestamp'; end if;
     if p.target='security' then
      foreach k in array array['nina','nina-national','dwd','gdacs','travel','cyber','demonstrations','cert-bund','pegel-maxau','utility-publications','kvv-departures'] loop
       s:=d->'sources'->k;
       age:=t-(s->>'lastSuccessfulAt')::timestamptz;
       age_limit:=case when k='kvv-departures' then interval '3 minutes' else interval '60 minutes' end;
       if (s->'ok') is distinct from 'true'::jsonb or age is null or age<interval '-5 minutes' or age>age_limit then errors:=array_append(errors,k); 
       elsif k='kvv-departures' then
        age:=t-(s->>'sourceTime')::timestamptz;
        if age is null or age<interval '-5 minutes' or age>interval '3 minutes' then errors:=array_append(errors,k||':sourceTime'); end if;
       end if;
      end loop;
     else
      age:=t-(d->>'lastSuccessfulAt')::timestamptz;
      if (d->'ok') is distinct from 'true'::jsonb or (d->'partial') is distinct from 'false'::jsonb or age is null or age<interval '-5 minutes' or age>interval '60 minutes' then errors:=array_append(errors,'kvv'); end if;
     end if;
     update soc_watchdog.probes set checked_at=t,published_at=stamp,result=case when cardinality(errors)=0 then 'ok' else 'stale_or_error' end,detail=array_to_string(errors,', ') where target=p.target;
    exception when others then
     update soc_watchdog.probes set checked_at=t,published_at=null,result='error',detail=left(sqlerrm,300) where target=p.target;
    end;
   elsif p.requested_at>clock_timestamp()-interval '2 minutes' then continue;
   else
    update soc_watchdog.probes set checked_at=clock_timestamp(),published_at=null,result='error',detail='No HTTP response' where target=p.target;
   end if;
  end if;
  endpoint:=case when p.target='security' then 'source-status.json' else 'kvv-source-status.json' end;
  update soc_watchdog.probes set request_id=net.http_get(url:='https://cybersecuritych8000.github.io/Karlsruhe-security-Monitor/'||endpoint||'?watchdog='||extract(epoch from clock_timestamp())::bigint,headers:='{"Cache-Control":"no-cache"}'::jsonb,timeout_milliseconds:=10000),requested_at=clock_timestamp() where target=p.target;
 end loop;
end;
$function$
$oldtick$ OR pg_get_functiondef('soc_watchdog.recover()'::regprocedure) <> $oldrecover$CREATE OR REPLACE FUNCTION soc_watchdog.recover()
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE p record; a record; response record; token text; workflow text; base_url constant text:='https://api.github.com/repos/CyberSecurityCH8000/Karlsruhe-security-Monitor/actions/workflows/'; stamp timestamptz:=clock_timestamp(); payload jsonb; blocked boolean;
BEGIN
 IF NOT pg_try_advisory_xact_lock(69732591) THEN RETURN; END IF;
 FOR a IN SELECT * FROM soc_watchdog.recovery ORDER BY target FOR UPDATE LOOP
  BEGIN
   SELECT * INTO p FROM soc_watchdog.probes WHERE target=a.target;
   workflow:=CASE WHEN a.target='security' THEN 'update-warnings.yml' ELSE 'update-public-reports.yml' END;
   IF a.dispatch_request IS NOT NULL THEN
    SELECT * INTO response FROM net._http_response WHERE id=a.dispatch_request;
    IF FOUND THEN
     UPDATE soc_watchdog.recovery SET last_http_status=response.status_code, dispatch_request=NULL,
       state=CASE WHEN response.status_code IN (200,204) AND NOT coalesce(response.timed_out,false) AND response.error_msg IS NULL THEN 'dispatch_accepted' ELSE 'dispatch_failed' END,checked_at=stamp WHERE target=a.target;
    ELSIF a.last_dispatch_at>stamp-interval '5 minutes' THEN CONTINUE;
    ELSE UPDATE soc_watchdog.recovery SET dispatch_request=NULL,state='dispatch_timeout',checked_at=stamp WHERE target=a.target;
    END IF;
    CONTINUE;
   END IF;
   -- KVV live departures are now retrieved directly by the app. Do not start a full
   -- build every three minutes solely to refresh the archived departure board.
   IF p.checked_at IS NOT NULL AND p.checked_at>stamp-interval '10 minutes' AND p.published_at IS NOT NULL AND p.published_at>stamp-interval '25 minutes'
      AND (p.result='ok' OR (a.target='security' AND p.result='stale_or_error' AND p.detail IN ('kvv-departures','kvv-departures:sourceTime'))) THEN
    UPDATE soc_watchdog.recovery SET state='fresh_no_dispatch',checked_at=stamp,check_request=NULL WHERE target=a.target;
    CONTINUE;
   END IF;
   IF a.last_dispatch_at>stamp-interval '30 minutes' THEN
    UPDATE soc_watchdog.recovery SET state='cooldown',checked_at=stamp,check_request=NULL WHERE target=a.target; CONTINUE;
   END IF;
   -- Dedicated GitHub Actions credential only; never use the DWD dispatch secret.
   SELECT decrypted_secret INTO token FROM vault.decrypted_secrets WHERE name='security_monitor_github_actions_token';
   IF token IS NULL OR length(token)<20 THEN
    UPDATE soc_watchdog.recovery SET state='missing_github_actions_token',checked_at=stamp,check_request=NULL WHERE target=a.target; CONTINUE;
   END IF;
   IF a.check_request IS NOT NULL THEN
    SELECT * INTO response FROM net._http_response WHERE id=a.check_request;
    IF NOT FOUND AND a.check_requested_at>stamp-interval '5 minutes' THEN CONTINUE; END IF;
    IF NOT FOUND OR response.status_code IS DISTINCT FROM 200 OR coalesce(response.timed_out,false) OR response.error_msg IS NOT NULL THEN
      UPDATE soc_watchdog.recovery SET state='run_check_failed',checked_at=stamp,check_request=NULL,last_http_status=response.status_code WHERE target=a.target; CONTINUE;
    END IF;
    payload:=response.content::jsonb;
    IF jsonb_typeof(payload->'workflow_runs') IS DISTINCT FROM 'array' OR a.check_requested_at<stamp-interval '10 minutes' THEN
      UPDATE soc_watchdog.recovery SET state='run_check_invalid',checked_at=stamp,check_request=NULL WHERE target=a.target; CONTINUE;
    END IF;
    SELECT EXISTS(SELECT 1 FROM jsonb_array_elements(payload->'workflow_runs') AS j(v) WHERE (v->>'status') IS DISTINCT FROM 'completed' AND NOT (coalesce((v->>'status') IN ('queued','pending','waiting','requested'),false) AND coalesce((v->>'updated_at')::timestamptz < stamp-interval '30 minutes',false))) INTO blocked;
    IF blocked THEN
      UPDATE soc_watchdog.recovery SET state='workflow_already_active',checked_at=stamp,check_request=NULL WHERE target=a.target; CONTINUE;
    END IF;
    UPDATE soc_watchdog.recovery SET dispatch_request=net.http_post(url:=base_url||workflow||'/dispatches',body:='{"ref":"main"}'::jsonb,headers:=jsonb_build_object('Authorization','Bearer '||token,'Accept','application/vnd.github+json','Content-Type','application/json','User-Agent','Karlsruhe-SOC-Watchdog'),timeout_milliseconds:=10000),last_dispatch_at=stamp,checked_at=stamp,check_request=NULL,state='dispatch_requested' WHERE target=a.target;
   ELSE
    UPDATE soc_watchdog.recovery SET check_request=net.http_get(url:=base_url||workflow||'/runs?branch=main&per_page=20',headers:='{"Accept":"application/vnd.github+json","User-Agent":"Karlsruhe-SOC-Watchdog"}'::jsonb,timeout_milliseconds:=10000),check_requested_at=stamp,checked_at=stamp,state='checking_workflow' WHERE target=a.target;
   END IF;
  EXCEPTION WHEN OTHERS THEN
   UPDATE soc_watchdog.recovery SET state='controller_error',checked_at=stamp,check_request=NULL WHERE target=a.target;
  END;
 END LOOP;
END;
$function$
$oldrecover$ THEN RAISE EXCEPTION 'Concurrent watchdog function change; reread before migration'; END IF;
END $guard$;
-- Extend the existing five-minute watchdog; no new cron, permissions or secrets.
ALTER TABLE soc_watchdog.probes DROP CONSTRAINT probes_target_check;
ALTER TABLE soc_watchdog.probes ADD CONSTRAINT probes_target_check CHECK (target IN ('security','kvv','national'));
ALTER TABLE soc_watchdog.recovery DROP CONSTRAINT recovery_target_check;
ALTER TABLE soc_watchdog.recovery ADD CONSTRAINT recovery_target_check CHECK (target IN ('security','kvv','national'));
CREATE OR REPLACE FUNCTION soc_watchdog.tick()
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog'
AS $function$
declare p record; r record; d jsonb; s jsonb; k text; age interval; errors text[]; stamp timestamptz; t timestamptz; endpoint text; age_limit interval;
begin
 for p in select * from soc_watchdog.probes for update loop
  if p.request_id is not null then
   select * into r from net._http_response where id=p.request_id;
   if found then
    errors:=array[]::text[]; stamp:=null; t:=r.created;
    begin
     if r.status_code is distinct from 200 or coalesce(r.timed_out,false) or r.error_msg is not null then raise exception 'HTTP transport failure'; end if;
     d:=r.content::jsonb; stamp:=(d->>CASE WHEN p.target='national' THEN 'retrievedAt' ELSE 'checkedAt' END)::timestamptz;
     if stamp is null or stamp>t+interval '5 minutes' then raise exception 'Invalid check timestamp'; end if;
     if p.target='national' then
      age:=t-(d->>'sourceTime')::timestamptz;
      if age is null or age<interval '-1 minute' or age>=interval '30 minutes'
         or stamp<t-interval '30 minutes' or stamp>t+interval '1 minute'
         or d->>'snapshot' IS DISTINCT FROM 'traffic/national-alerts.json.gz'
         or coalesce(d->>'sha256','') !~ '^[0-9a-f]{64}
      foreach k in array array['nina','nina-national','dwd','gdacs','travel','cyber','demonstrations','cert-bund','pegel-maxau','utility-publications','kvv-departures'] loop
       s:=d->'sources'->k;
       age:=t-(s->>'lastSuccessfulAt')::timestamptz;
       age_limit:=case when k='kvv-departures' then interval '3 minutes' else interval '60 minutes' end;
       if (s->'ok') is distinct from 'true'::jsonb or age is null or age<interval '-5 minutes' or age>age_limit then errors:=array_append(errors,k); 
       elsif k='kvv-departures' then
        age:=t-(s->>'sourceTime')::timestamptz;
        if age is null or age<interval '-5 minutes' or age>interval '3 minutes' then errors:=array_append(errors,k||':sourceTime'); end if;
       end if;
      end loop;
     else
      age:=t-(d->>'lastSuccessfulAt')::timestamptz;
      if (d->'ok') is distinct from 'true'::jsonb or (d->'partial') is distinct from 'false'::jsonb or age is null or age<interval '-5 minutes' or age>interval '60 minutes' then errors:=array_append(errors,'kvv'); end if;
     end if;
     update soc_watchdog.probes set checked_at=t,published_at=stamp,result=case when cardinality(errors)=0 then 'ok' else 'stale_or_error' end,detail=array_to_string(errors,', ') where target=p.target;
    exception when others then
     update soc_watchdog.probes set checked_at=t,published_at=null,result='error',detail=left(sqlerrm,300) where target=p.target;
    end;
   elsif p.requested_at>clock_timestamp()-interval '2 minutes' then continue;
   else
    update soc_watchdog.probes set checked_at=clock_timestamp(),published_at=null,result='error',detail='No HTTP response' where target=p.target;
   end if;
  end if;
  endpoint:=case p.target when 'security' then 'source-status.json' when 'national' then 'traffic/national-source-status.json' else 'kvv-source-status.json' end;
  update soc_watchdog.probes set request_id=net.http_get(url:='https://cybersecuritych8000.github.io/Karlsruhe-security-Monitor/'||endpoint||'?watchdog='||extract(epoch from clock_timestamp())::bigint,headers:='{"Cache-Control":"no-cache"}'::jsonb,timeout_milliseconds:=10000),requested_at=clock_timestamp() where target=p.target;
 end loop;
end;
$function$

         or jsonb_typeof(d->'items') IS DISTINCT FROM 'number'
         then errors:=array_append(errors,'national source/metadata stale or invalid'); end if;
     elsif p.target='security' then
      foreach k in array array['nina','nina-national','dwd','gdacs','travel','cyber','demonstrations','cert-bund','pegel-maxau','utility-publications','kvv-departures'] loop
       s:=d->'sources'->k;
       age:=t-(s->>'lastSuccessfulAt')::timestamptz;
       age_limit:=case when k='kvv-departures' then interval '3 minutes' else interval '60 minutes' end;
       if (s->'ok') is distinct from 'true'::jsonb or age is null or age<interval '-5 minutes' or age>age_limit then errors:=array_append(errors,k); 
       elsif k='kvv-departures' then
        age:=t-(s->>'sourceTime')::timestamptz;
        if age is null or age<interval '-5 minutes' or age>interval '3 minutes' then errors:=array_append(errors,k||':sourceTime'); end if;
       end if;
      end loop;
     else
      age:=t-(d->>'lastSuccessfulAt')::timestamptz;
      if (d->'ok') is distinct from 'true'::jsonb or (d->'partial') is distinct from 'false'::jsonb or age is null or age<interval '-5 minutes' or age>interval '60 minutes' then errors:=array_append(errors,'kvv'); end if;
     end if;
     update soc_watchdog.probes set checked_at=t,published_at=stamp,result=case when cardinality(errors)=0 then 'ok' else 'stale_or_error' end,detail=array_to_string(errors,', ') where target=p.target;
    exception when others then
     update soc_watchdog.probes set checked_at=t,published_at=null,result='error',detail=left(sqlerrm,300) where target=p.target;
    end;
   elsif p.requested_at>clock_timestamp()-interval '2 minutes' then continue;
   else
    update soc_watchdog.probes set checked_at=clock_timestamp(),published_at=null,result='error',detail='No HTTP response' where target=p.target;
   end if;
  end if;
  endpoint:=case when p.target='security' then 'source-status.json' else 'kvv-source-status.json' end;
  update soc_watchdog.probes set request_id=net.http_get(url:='https://cybersecuritych8000.github.io/Karlsruhe-security-Monitor/'||endpoint||'?watchdog='||extract(epoch from clock_timestamp())::bigint,headers:='{"Cache-Control":"no-cache"}'::jsonb,timeout_milliseconds:=10000),requested_at=clock_timestamp() where target=p.target;
 end loop;
end;
$function$

CREATE OR REPLACE FUNCTION soc_watchdog.recover()
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE p record; a record; response record; token text; workflow text; base_url constant text:='https://api.github.com/repos/CyberSecurityCH8000/Karlsruhe-security-Monitor/actions/workflows/'; stamp timestamptz:=clock_timestamp(); payload jsonb; blocked boolean;
BEGIN
 IF NOT pg_try_advisory_xact_lock(69732591) THEN RETURN; END IF;
 FOR a IN SELECT * FROM soc_watchdog.recovery ORDER BY target FOR UPDATE LOOP
  BEGIN
   SELECT * INTO p FROM soc_watchdog.probes WHERE target=a.target;
   workflow:=CASE a.target WHEN 'security' THEN 'update-warnings.yml' WHEN 'national' THEN 'national-traffic.yml' ELSE 'update-public-reports.yml' END;
   IF a.dispatch_request IS NOT NULL THEN
    SELECT * INTO response FROM net._http_response WHERE id=a.dispatch_request;
    IF FOUND THEN
     UPDATE soc_watchdog.recovery SET last_http_status=response.status_code, dispatch_request=NULL,
       state=CASE WHEN response.status_code IN (200,204) AND NOT coalesce(response.timed_out,false) AND response.error_msg IS NULL THEN 'dispatch_accepted' ELSE 'dispatch_failed' END,checked_at=stamp WHERE target=a.target;
    ELSIF a.last_dispatch_at>stamp-interval '5 minutes' THEN CONTINUE;
    ELSE UPDATE soc_watchdog.recovery SET dispatch_request=NULL,state='dispatch_timeout',checked_at=stamp WHERE target=a.target;
    END IF;
    CONTINUE;
   END IF;
   -- KVV live departures are now retrieved directly by the app. Do not start a full
   -- build every three minutes solely to refresh the archived departure board.
   IF p.checked_at IS NOT NULL AND p.checked_at>stamp-interval '10 minutes' AND p.published_at IS NOT NULL AND p.published_at>stamp-interval '25 minutes'
      AND (p.result='ok' OR (a.target='security' AND p.result='stale_or_error' AND p.detail IN ('kvv-departures','kvv-departures:sourceTime'))) THEN
    UPDATE soc_watchdog.recovery SET state='fresh_no_dispatch',checked_at=stamp,check_request=NULL WHERE target=a.target;
    CONTINUE;
   END IF;
   IF a.last_dispatch_at>stamp-interval '30 minutes' THEN
    UPDATE soc_watchdog.recovery SET state='cooldown',checked_at=stamp,check_request=NULL WHERE target=a.target; CONTINUE;
   END IF;
   -- Dedicated GitHub Actions credential only; never use the DWD dispatch secret.
   SELECT decrypted_secret INTO token FROM vault.decrypted_secrets WHERE name='security_monitor_github_actions_token';
   IF token IS NULL OR length(token)<20 THEN
    UPDATE soc_watchdog.recovery SET state='missing_github_actions_token',checked_at=stamp,check_request=NULL WHERE target=a.target; CONTINUE;
   END IF;
   IF a.check_request IS NOT NULL THEN
    SELECT * INTO response FROM net._http_response WHERE id=a.check_request;
    IF NOT FOUND AND a.check_requested_at>stamp-interval '5 minutes' THEN CONTINUE; END IF;
    IF NOT FOUND OR response.status_code IS DISTINCT FROM 200 OR coalesce(response.timed_out,false) OR response.error_msg IS NOT NULL THEN
      UPDATE soc_watchdog.recovery SET state='run_check_failed',checked_at=stamp,check_request=NULL,last_http_status=response.status_code WHERE target=a.target; CONTINUE;
    END IF;
    payload:=response.content::jsonb;
    IF jsonb_typeof(payload->'workflow_runs') IS DISTINCT FROM 'array' OR a.check_requested_at<stamp-interval '10 minutes' THEN
      UPDATE soc_watchdog.recovery SET state='run_check_invalid',checked_at=stamp,check_request=NULL WHERE target=a.target; CONTINUE;
    END IF;
    SELECT EXISTS(SELECT 1 FROM jsonb_array_elements(payload->'workflow_runs') AS j(v) WHERE (v->>'status') IS DISTINCT FROM 'completed' AND NOT (coalesce((v->>'status') IN ('queued','pending','waiting','requested'),false) AND coalesce((v->>'updated_at')::timestamptz < stamp-interval '30 minutes',false))) INTO blocked;
    IF blocked THEN
      UPDATE soc_watchdog.recovery SET state='workflow_already_active',checked_at=stamp,check_request=NULL WHERE target=a.target; CONTINUE;
    END IF;
    UPDATE soc_watchdog.recovery SET dispatch_request=net.http_post(url:=base_url||workflow||'/dispatches',body:='{"ref":"main"}'::jsonb,headers:=jsonb_build_object('Authorization','Bearer '||token,'Accept','application/vnd.github+json','Content-Type','application/json','User-Agent','Karlsruhe-SOC-Watchdog'),timeout_milliseconds:=10000),last_dispatch_at=stamp,checked_at=stamp,check_request=NULL,state='dispatch_requested' WHERE target=a.target;
   ELSE
    UPDATE soc_watchdog.recovery SET check_request=net.http_get(url:=base_url||workflow||'/runs?branch=main&per_page=20',headers:='{"Accept":"application/vnd.github+json","User-Agent":"Karlsruhe-SOC-Watchdog"}'::jsonb,timeout_milliseconds:=10000),check_requested_at=stamp,checked_at=stamp,state='checking_workflow' WHERE target=a.target;
   END IF;
  EXCEPTION WHEN OTHERS THEN
   UPDATE soc_watchdog.recovery SET state='controller_error',checked_at=stamp,check_request=NULL WHERE target=a.target;
  END;
 END LOOP;
END;
$function$

INSERT INTO soc_watchdog.probes(target) VALUES('national') ON CONFLICT DO NOTHING;
INSERT INTO soc_watchdog.recovery(target) VALUES('national') ON CONFLICT DO NOTHING;
