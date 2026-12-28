-- Read-only regression against the INSTALLED recovery expressions.
DO $test$
DECLARE
  def text := pg_get_functiondef('soc_watchdog.recover()'::regprocedure);
  freshness text;
  cooldown text;
  good boolean;
BEGIN
  SELECT m[1] INTO freshness FROM regexp_matches(def,
    $r$p\.published_at>stamp-\((CASE[^\n]+END)\)$r$) m;
  SELECT m[1] INTO cooldown FROM regexp_matches(def,
    $r$a\.last_dispatch_at>stamp-\((CASE[^\n]+END)\)$r$) m;
  IF freshness IS NULL OR cooldown IS NULL THEN RAISE EXCEPTION 'Missing recovery policy'; END IF;
  EXECUTE format(
    'SELECT bool_and(
      (a.published_age < (%s)) = a.fresh_expected AND
      (a.dispatch_age < (%s)) = a.cool_expected
     ) FROM (VALUES
      (''security'',interval ''299 seconds'',interval ''539 seconds'',true,true),
      (''security'',interval ''300 seconds'',interval ''540 seconds'',false,false),
      (''security'',interval ''15 minutes'',interval ''30 minutes'',false,false),
      (''security'',interval ''10 minutes'',interval ''599.89 seconds'',false,false),
      (''national'',interval ''899 seconds'',interval ''899 seconds'',true,true),
      (''national'',interval ''900 seconds'',interval ''900 seconds'',false,false),
      (''kvv'',interval ''299 seconds'',interval ''539 seconds'',true,true),
      (''kvv'',interval ''300 seconds'',interval ''540 seconds'',false,false),
      (''kvv'',interval ''10 minutes'',interval ''599.89 seconds'',false,false),
      (''kvv'',interval ''25 minutes'',interval ''30 minutes'',false,false),
      (''stuttgart'',interval ''82799 seconds'',interval ''1799 seconds'',true,true),
      (''stuttgart'',interval ''82800 seconds'',interval ''1800 seconds'',false,false)
     ) AS a(target,published_age,dispatch_age,fresh_expected,cool_expected)',
    freshness,cooldown) INTO good;
  IF good IS DISTINCT FROM true THEN RAISE EXCEPTION 'Recovery boundary regression'; END IF;
  IF position('pg_try_advisory_xact_lock' IN def)=0
     OR position('FOR UPDATE LOOP' IN def)=0
     OR position('workflow_already_active' IN def)=0
     OR position('run_check_failed' IN def)=0
     OR position('run_check_invalid' IN def)=0 THEN
    RAISE EXCEPTION 'Recovery safety guard missing';
  END IF;
END;
$test$;
SELECT 'PASS: installed policy, twelve boundary cases, existing safety guards' AS result;
