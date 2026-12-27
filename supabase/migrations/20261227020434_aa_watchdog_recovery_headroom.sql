-- AA: prepare recovery before the 15-minute archive deadline.
-- Existing five-minute cron, active-run check, HTTP error handling and secrets stay unchanged.
DO $migration$
DECLARE
  old_def text := pg_get_functiondef('soc_watchdog.recover()'::regprocedure);
  new_def text;
  old_fresh text := $s$CASE WHEN a.target='national' THEN interval '15 minutes' WHEN a.target='stuttgart' THEN interval '23 hours' ELSE interval '25 minutes' END$s$;
  new_fresh text := $s$CASE WHEN a.target='security' THEN interval '5 minutes' WHEN a.target='national' THEN interval '15 minutes' WHEN a.target='stuttgart' THEN interval '23 hours' ELSE interval '25 minutes' END$s$;
  old_cool text := $s$CASE WHEN a.target='national' THEN interval '15 minutes' ELSE interval '30 minutes' END$s$;
  new_cool text := $s$CASE WHEN a.target='security' THEN interval '10 minutes' WHEN a.target='national' THEN interval '15 minutes' ELSE interval '30 minutes' END$s$;
  pre_owner oid;
  pre_acl aclitem[];
  good boolean;
BEGIN
  SELECT proowner,proacl INTO pre_owner,pre_acl FROM pg_proc WHERE oid='soc_watchdog.recover()'::regprocedure;
  IF position(new_fresh IN old_def)>0 AND position(new_cool IN old_def)>0 THEN RETURN; END IF;
  IF (length(old_def)-length(replace(old_def,old_fresh,'')))/length(old_fresh) <> 1
     OR (length(old_def)-length(replace(old_def,old_cool,'')))/length(old_cool) <> 1 THEN
    RAISE EXCEPTION 'Recovery definition changed; review before applying';
  END IF;
  new_def := replace(replace(old_def,old_fresh,new_fresh),old_cool,new_cool);
  IF replace(replace(new_def,new_fresh,old_fresh),new_cool,old_cool) IS DISTINCT FROM old_def THEN
    RAISE EXCEPTION 'Unexpected recovery edit';
  END IF;
  -- Evaluate the actual replacement expressions for every existing target.
  EXECUTE format(
    'SELECT bool_and((%s)=a.fresh AND (%s)=a.cool) FROM (VALUES
      (''security'',interval ''5 minutes'',interval ''10 minutes''),
      (''national'',interval ''15 minutes'',interval ''15 minutes''),
      (''stuttgart'',interval ''23 hours'',interval ''30 minutes''),
      (''kvv'',interval ''25 minutes'',interval ''30 minutes'')
    ) AS a(target,fresh,cool)',new_fresh,new_cool) INTO good;
  IF good IS DISTINCT FROM true THEN RAISE EXCEPTION 'Recovery interval regression'; END IF;
  EXECUTE new_def;
  IF pg_get_functiondef('soc_watchdog.recover()'::regprocedure) IS DISTINCT FROM new_def THEN
    RAISE EXCEPTION 'Unexpected installed definition';
  END IF;
  IF EXISTS(SELECT 1 FROM pg_proc WHERE oid='soc_watchdog.recover()'::regprocedure
    AND (proowner IS DISTINCT FROM pre_owner OR proacl IS DISTINCT FROM pre_acl)) THEN
    RAISE EXCEPTION 'Recovery permissions changed';
  END IF;
END;
$migration$;
