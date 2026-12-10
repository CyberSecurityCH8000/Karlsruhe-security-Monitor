DO $migration$
DECLARE d text := pg_get_functiondef('soc_watchdog.recover()'::regprocedure);
BEGIN
 IF md5(d) <> 'ec6d8d6844b073ec2d860d345bba445b' THEN RAISE EXCEPTION 'Recovery definition changed; reread before migration'; END IF;
 IF position('p.published_at>stamp-interval ''25 minutes''' in d)=0 OR position('a.last_dispatch_at>stamp-interval ''30 minutes''' in d)=0 THEN RAISE EXCEPTION 'Expected recovery thresholds absent'; END IF;
 d:=replace(d,'p.published_at>stamp-interval ''25 minutes''','p.published_at>stamp-(CASE WHEN a.target=''national'' THEN interval ''15 minutes'' ELSE interval ''25 minutes'' END)');
 d:=replace(d,'a.last_dispatch_at>stamp-interval ''30 minutes''','a.last_dispatch_at>stamp-(CASE WHEN a.target=''national'' THEN interval ''15 minutes'' ELSE interval ''30 minutes'' END)');
 EXECUTE d;
END;
$migration$;
