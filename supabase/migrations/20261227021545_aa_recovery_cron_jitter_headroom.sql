-- Existing five-minute cron can arrive just before the ten-minute cooldown boundary.
-- Nine minutes retains a full-cycle cooldown while allowing that preflight tick.
DO $migration$
DECLARE
  old_def text := pg_get_functiondef('soc_watchdog.recover()'::regprocedure);
  old_policy text := $s$CASE WHEN a.target='security' THEN interval '10 minutes' WHEN a.target='national' THEN interval '15 minutes' ELSE interval '30 minutes' END$s$;
  new_policy text := $s$CASE WHEN a.target='security' THEN interval '9 minutes' WHEN a.target='national' THEN interval '15 minutes' ELSE interval '30 minutes' END$s$;
  pre_owner oid;
  pre_acl aclitem[];
  changed text;
BEGIN
  IF position(new_policy IN old_def)>0 THEN RETURN; END IF;
  IF (length(old_def)-length(replace(old_def,old_policy,'')))/length(old_policy) <> 1 THEN
    RAISE EXCEPTION 'Recovery policy changed; review before applying';
  END IF;
  SELECT proowner,proacl INTO pre_owner,pre_acl FROM pg_proc WHERE oid='soc_watchdog.recover()'::regprocedure;
  changed := replace(old_def,old_policy,new_policy);
  IF replace(changed,new_policy,old_policy) IS DISTINCT FROM old_def THEN RAISE EXCEPTION 'Unexpected recovery edit'; END IF;
  EXECUTE changed;
  IF pg_get_functiondef('soc_watchdog.recover()'::regprocedure) IS DISTINCT FROM changed
    OR EXISTS(SELECT 1 FROM pg_proc WHERE oid='soc_watchdog.recover()'::regprocedure AND
      (proowner IS DISTINCT FROM pre_owner OR proacl IS DISTINCT FROM pre_acl)) THEN
    RAISE EXCEPTION 'Unexpected recovery definition or permissions';
  END IF;
END;
$migration$;
