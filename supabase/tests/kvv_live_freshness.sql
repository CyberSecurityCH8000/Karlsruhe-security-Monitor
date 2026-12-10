-- Read-only checks against the real public KVV record, not the archived Pages file.
WITH base AS (
 SELECT payload AS p,retrieved_at AS r,checked_at AS c,(payload->>'sourceTime')::timestamptz AS s
 FROM public.soc_vrn_boards WHERE id='kvv:7000408'
), cases AS (
 SELECT 'current' AS name,p,r,c,clock_timestamp() AS n,'ok'::text AS state,true AS wanted FROM base
 UNION ALL SELECT 'unavailable',p,r,c,clock_timestamp(),'unavailable',false FROM base
 UNION ALL SELECT 'source-expired',p,r,c,s+interval '181 seconds','ok',false FROM base
 UNION ALL SELECT 'wrong-stop',jsonb_set(p,'{stopId}','"other"'),r,c,clock_timestamp(),'ok',false FROM base
 UNION ALL SELECT 'fake-gps',jsonb_set(p,'{gps}','true'),r,c,clock_timestamp(),'ok',false FROM base
 UNION ALL SELECT 'mismatched-retrieval',p,r-interval '1 second',c,clock_timestamp(),'ok',false FROM base
 UNION ALL SELECT 'malformed-items',jsonb_set(p,'{items}','null'),r,c,clock_timestamp(),'ok',false FROM base
)
SELECT name,soc_kvv_private.fresh(p,c,r,state,n) AS observed,wanted,
 soc_kvv_private.fresh(p,c,r,state,n)=wanted AS passed FROM cases;
