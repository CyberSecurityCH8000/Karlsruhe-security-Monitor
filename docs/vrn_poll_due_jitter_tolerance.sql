DO $repair$
DECLARE original text:=pg_get_functiondef('soc_vrn_private.tick()'::regprocedure);
BEGIN
 IF md5(original)<>'efea03f306d52a3c2d151eb0cba0e83d' THEN RAISE EXCEPTION 'VRN tick changed concurrently'; END IF;
 IF position('last_requested<=v_now-make_interval(secs=>interval_seconds)' in original)=0 THEN RAISE EXCEPTION 'Expected polling comparison missing'; END IF;
 EXECUTE replace(original,'last_requested<=v_now-make_interval(secs=>interval_seconds)','last_requested<=v_now-make_interval(secs=>greatest(interval_seconds-5,1))');
END $repair$;