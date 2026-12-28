-- Read actual installed expressions; do not test a disconnected copy of old policy.
DO $test$
DECLARE
  d text := pg_get_functiondef('soc_watchdog.recover()'::regprocedure);
  freshness text;
  cooldown text;
  good boolean;
BEGIN
  SELECT m[1] INTO freshness FROM regexp_matches(d,
    $r$p\.published_at>stamp-\((CASE[^\n]+END)\)$r$) m;
  SELECT m[1] INTO cooldown FROM regexp_matches(d,
    $r$a\.last_dispatch_at>stamp-\((CASE[^\n]+END)\)$r$) m;
  IF freshness IS NULL OR cooldown IS NULL THEN RAISE EXCEPTION 'Missing installed recovery policy'; END IF;
  IF (SELECT count(*) FROM cron.job WHERE jobname='security-monitor-public-watchdog'
    AND schedule='*/5 * * * *' AND active)<>1 THEN RAISE EXCEPTION 'Existing watchdog cron changed'; END IF;
  EXECUTE format('SELECT bool_and(
    (a.age < (%s))=a.expected_fresh AND (a.age < (%s))=a.expected_cooldown)
    FROM (VALUES
      (''national'',interval ''14 minutes'',true,true),
      (''national'',interval ''15 minutes'',false,false),
      (''national'',interval ''23 minutes'',false,false),
      (''security'',interval ''23 minutes'',false,false),
      (''security'',interval ''26 minutes'',false,false),
      (''kvv'',interval ''29 minutes'',false,false),
      (''kvv'',interval ''30 minutes'',false,false)
    ) AS a(target,age,expected_fresh,expected_cooldown)',freshness,cooldown) INTO good;
  IF good IS DISTINCT FROM true THEN RAISE EXCEPTION 'Installed recovery boundary regression'; END IF;
END;
$test$;
SELECT 'PASS: seven installed policy cases and unchanged five-minute cron' AS result;
