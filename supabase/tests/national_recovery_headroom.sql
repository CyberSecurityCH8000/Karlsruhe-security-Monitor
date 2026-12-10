DO $test$
DECLARE d text := pg_get_functiondef('soc_watchdog.recover()'::regprocedure);
BEGIN
 IF position('p.published_at>stamp-(CASE WHEN a.target=''national'' THEN interval ''15 minutes'' ELSE interval ''25 minutes'' END)' in d)=0 OR position('a.last_dispatch_at>stamp-(CASE WHEN a.target=''national'' THEN interval ''15 minutes'' ELSE interval ''30 minutes'' END)' in d)=0 THEN RAISE EXCEPTION 'Actual recovery thresholds differ'; END IF;
 IF (SELECT count(*) FROM cron.job WHERE jobname='security-monitor-public-watchdog' AND schedule='*/5 * * * *' AND active)<>1 THEN RAISE EXCEPTION 'Existing watchdog cron changed'; END IF;
 IF EXISTS(WITH cases(target,age_minutes,expected_fresh,expected_cooldown) AS (VALUES ('national',14,true,true),('national',15,false,false),('national',23,false,false),('security',23,true,true),('security',26,false,true),('kvv',29,false,true),('kvv',30,false,false)) SELECT 1 FROM cases WHERE (age_minutes < CASE WHEN target='national' THEN 15 ELSE 25 END)<>expected_fresh OR (age_minutes < CASE WHEN target='national' THEN 15 ELSE 30 END)<>expected_cooldown) THEN RAISE EXCEPTION 'Recovery boundary regression'; END IF;
END;
$test$;
