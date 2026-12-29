WITH cases(target,age_minutes,dispatch_minutes,expected_fresh,expected_cool) AS (VALUES
('national',0.0,0.0,true,true),('national',4.99,8.99,true,true),('national',5.0,9.0,false,false),('national',5.01,9.01,false,false),
('national',15.0,15.0,false,false),('national',25.0,30.0,false,false),('national',29.9,45.0,false,false),
('security',4.99,8.99,true,true),('security',5.0,9.0,false,false),('security',5.01,9.01,false,false),
('kvv',4.99,8.99,true,true),('kvv',5.0,9.0,false,false),('kvv',5.01,9.01,false,false),
('stuttgart',1379.99,29.99,true,true),('stuttgart',1380.0,30.0,false,false),('stuttgart',1380.01,30.01,false,false),
('unknown',24.99,29.99,true,true),('unknown',25.0,30.0,false,false),('unknown',25.01,30.01,false,false)),
checked AS (SELECT a.*, (age_minutes*interval '1 minute'<(CASE WHEN a.target='security' THEN interval '5 minutes' WHEN a.target='kvv' THEN interval '5 minutes' WHEN a.target='national' THEN interval '5 minutes' WHEN a.target='stuttgart' THEN interval '23 hours' ELSE interval '25 minutes' END))=expected_fresh AND (dispatch_minutes*interval '1 minute'<(CASE WHEN a.target='security' THEN interval '9 minutes' WHEN a.target='kvv' THEN interval '9 minutes' WHEN a.target='national' THEN interval '9 minutes' ELSE interval '30 minutes' END))=expected_cool AS ok FROM cases a)
SELECT count(*) cases,bool_and(ok) all_passed,
position($s$CASE WHEN a.target='security' THEN interval '5 minutes' WHEN a.target='kvv' THEN interval '5 minutes' WHEN a.target='national' THEN interval '5 minutes' WHEN a.target='stuttgart' THEN interval '23 hours' ELSE interval '25 minutes' END$s$ in pg_get_functiondef('soc_watchdog.recover()'::regprocedure))>0 installed_fresh_policy,
position($s$CASE WHEN a.target='security' THEN interval '9 minutes' WHEN a.target='kvv' THEN interval '9 minutes' WHEN a.target='national' THEN interval '9 minutes' ELSE interval '30 minutes' END$s$ in pg_get_functiondef('soc_watchdog.recover()'::regprocedure))>0 installed_cool_policy FROM checked;