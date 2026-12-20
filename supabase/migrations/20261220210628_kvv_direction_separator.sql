-- Production readback 20.12.2026: the original HTTP 200 response rejected with
-- "Unsupported EFA text/identity" contained two line 31 directions with the HTML
-- separator. The patched parser accepted all 40 rows, including both directions,
-- with the original 22:05:00 CET source clock. This is not a GPS or push test.
-- Normalize the single observed HTML separator in an already isolated direction text field.
-- Leave unsupported entities, raw markup, identity and freshness checks unchanged.
DO $patch$
DECLARE
  definition text := pg_get_functiondef('soc_kvv_private.parse(text,timestamptz,text)'::regprocedure);
  needle constant text := 'direction:=btrim(direction_match[1])';
  fixed constant text := $replacement$direction:=btrim(replace(direction_match[1],' &gt; ',' → '))$replacement$;
BEGIN
  IF md5(definition) <> 'f0bf8698ecb55a8fdd5cd82572832965'
    OR (length(definition)-length(replace(definition, needle, ''))) <> length(needle)
  THEN RAISE EXCEPTION 'KVV parser changed; reread before migration'; END IF;
  EXECUTE replace(definition, needle, fixed);
END
$patch$;
