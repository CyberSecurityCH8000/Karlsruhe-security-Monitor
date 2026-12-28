-- KVV notices: preflight before the requested 15-minute refresh target.
-- The minute departure cache and the existing five-minute cron are unchanged.
DO $migration$
DECLARE
  old_def text := pg_get_functiondef('soc_watchdog.recover()'::regprocedure);
  new_def text;
  old_fresh text := $s$CASE WHEN a.target='security' THEN interval '5 minutes' WHEN a.target='national' THEN interval '15 minutes' WHEN a.target='stuttgart' THEN interval '23 hours' ELSE interval '25 minutes' END$s$;
  new_fresh text := $s$CASE WHEN a.target='security' THEN interval '5 minutes' WHEN a.target='kvv' THEN interval '5 minutes' WHEN a.target='national' THEN interval '15 minutes' WHEN a.target='stuttgart' THEN interval '23 hours' ELSE interval '25 minutes' END$s$;
  old_cool text := $s$CASE WHEN a.target='security' THEN interval '9 minutes' WHEN a.target='national' THEN interval '15 minutes' ELSE interval '30 minutes' END$s$;
  new_cool text := $s$CASE WHEN a.target='security' THEN interval '9 minutes' WHEN a.target='kvv' THEN interval '9 minutes' WHEN a.target='national' THEN interval '15 minutes' ELSE interval '30 minutes' END$s$;
  pre_owner oid;
  pre_acl aclitem[];
  pre_security boolean;
  pre_config text[];
  good boolean;
BEGIN
  IF position(new_fresh IN old_def)>0 AND position(new_cool IN old_def)>0 THEN RETURN; END IF;
  IF md5(old_def)<>'146dc056896d8c48444f5af48e991898' THEN
    RAISE EXCEPTION 'Recovery changed; review before migration';
  END IF;
  IF (length(old_def)-length(replace(old_def,old_fresh,'')))/length(old_fresh)<>1
     OR (length(old_def)-length(replace(old_def,old_cool,'')))/length(old_cool)<>1 THEN
    RAISE EXCEPTION 'Expected recovery policies absent or duplicated';
  END IF;
  SELECT proowner,proacl,prosecdef,proconfig INTO pre_owner,pre_acl,pre_security,pre_config
    FROM pg_proc WHERE oid='soc_watchdog.recover()'::regprocedure;
  new_def:=replace(replace(old_def,old_fresh,new_fresh),old_cool,new_cool);
  IF replace(replace(new_def,new_fresh,old_fresh),new_cool,old_cool) IS DISTINCT FROM old_def THEN
    RAISE EXCEPTION 'Unexpected recovery edit';
  END IF;
  EXECUTE format('SELECT bool_and((%s)=a.fresh AND (%s)=a.cool) FROM (VALUES
    (''security'',interval ''5 minutes'',interval ''9 minutes''),
    (''kvv'',interval ''5 minutes'',interval ''9 minutes''),
    (''national'',interval ''15 minutes'',interval ''15 minutes''),
    (''stuttgart'',interval ''23 hours'',interval ''30 minutes''),
    (''unknown'',interval ''25 minutes'',interval ''30 minutes'')
    ) AS a(target,fresh,cool)',new_fresh,new_cool) INTO good;
  IF good IS DISTINCT FROM true THEN RAISE EXCEPTION 'Recovery policy regression'; END IF;
  EXECUTE new_def;
  IF pg_get_functiondef('soc_watchdog.recover()'::regprocedure) IS DISTINCT FROM new_def
     OR EXISTS(SELECT 1 FROM pg_proc WHERE oid='soc_watchdog.recover()'::regprocedure AND
       (proowner IS DISTINCT FROM pre_owner OR proacl IS DISTINCT FROM pre_acl
        OR prosecdef IS DISTINCT FROM pre_security OR proconfig IS DISTINCT FROM pre_config)) THEN
    RAISE EXCEPTION 'Unexpected installed definition or permissions';
  END IF;
END;
$migration$;
