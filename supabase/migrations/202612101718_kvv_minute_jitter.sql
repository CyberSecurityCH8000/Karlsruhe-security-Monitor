DO $$ DECLARE d text:=pg_get_functiondef('soc_kvv_private.tick()'::regprocedure); BEGIN
 IF position('stamp-interval ''60 seconds''' in d)=0 THEN RAISE EXCEPTION 'Unexpected KVV interval definition'; END IF;
 EXECUTE replace(d,'stamp-interval ''60 seconds''','stamp-interval ''55 seconds''');
END $$;
