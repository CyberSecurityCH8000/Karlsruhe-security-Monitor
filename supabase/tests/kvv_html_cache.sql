-- Synthetic operator-shaped fixture; no production clocks or rows are changed.
DO $$
DECLARE body text:='<div class="std3_departure-line" data-stop="7000408" data-server-now="2026-12-10T18:00:00" data-date="20261210" data-rtime="2026121018.0017.00" data-realtime-id="fixture-1"><div class="std3_dm-time std3_dm-result-row">18:11</div><div class="std3_dm-time std3_dm-result-row std3_realtime-column">18:17</div><span class="std3_mot-label"><span class="std3_sr-only">Straßenbahn </span>4</span><a></a>Oberreut <span class="std3_secFont">Gleis 1</span></div>';
 url text:='https://projekte.kvv-efa.de/sl3-alone/XSLT_DM_REQUEST?nameInfo_dm=7000408&useRealtime=1';
 stamp timestamptz:='2026-12-10T17:00:01Z';p jsonb;bad text;passed integer:=0;prior text;
BEGIN
 SELECT md5(payload::text) INTO prior FROM public.soc_vrn_boards WHERE id='kvv:7000408';
 p:=soc_kvv_private.parse(body,stamp,url);
 IF p->'items'->0->>'delayMinutes'<>'6' OR p->>'gps'<>'false' OR p->>'sourceTime'<>'2026-12-10T17:00:00+00:00' THEN RAISE EXCEPTION 'Baseline forecast mismatch';END IF;passed:=passed+1;
 p:=soc_kvv_private.parse(body,'2026-12-10T17:03:00Z',url);passed:=passed+1;
 FOREACH bad IN ARRAY ARRAY[
  replace(body,'7000408','7000409'),body||body,'<html>no board</html>',
  replace(body,'2026121018.0017.00','2026121018.0059.00'),
  replace(body,'18:17</div>','soon</div>'),
  replace(body,'data-realtime-id="fixture-1"',''),
  replace(body,'2026-12-10T18:00:00','2026-12-10T17:00:00')
 ] LOOP
  BEGIN
   p:=soc_kvv_private.parse(bad,stamp,url);
  EXCEPTION WHEN OTHERS THEN passed:=passed+1;CONTINUE;
  END;
  RAISE EXCEPTION 'Invalid fixture was accepted';
 END LOOP;
 BEGIN p:=soc_kvv_private.parse(body,'2026-12-10T17:03:01Z',url);RAISE EXCEPTION USING ERRCODE='P0002',MESSAGE='Stale fixture accepted';EXCEPTION WHEN SQLSTATE 'P0002' THEN RAISE;WHEN OTHERS THEN passed:=passed+1;END;
 FOREACH bad IN ARRAY ARRAY['2026-03-29T02:30:00','2026-10-25T02:30:00'] LOOP
  BEGIN p:=to_jsonb(soc_kvv_private.clock(bad));RAISE EXCEPTION USING ERRCODE='P0002',MESSAGE='DST fixture accepted';EXCEPTION WHEN SQLSTATE 'P0002' THEN RAISE;WHEN OTHERS THEN passed:=passed+1;END;
 END LOOP;
 p:=soc_kvv_private.parse(replace(replace(body,'2026121018.0017.00','NaNNaN'),'18:17</div>','<span class="std3_cancelled">fällt aus</span></div>'),stamp,url);
 IF p->'items'->0->>'status'<>'cancelled' OR p->'items'->0->'expectedAt'<>'null'::jsonb THEN RAISE EXCEPTION 'Cancellation mismatch';END IF;passed:=passed+1;
 p:=soc_kvv_private.parse(replace(body,'18:17</div>',' </div>'),stamp,url);
 IF p->'items'->0->>'status'<>'scheduled-only' THEN RAISE EXCEPTION 'Schedule-only mismatch';END IF;passed:=passed+1;
 IF prior IS DISTINCT FROM (SELECT md5(payload::text) FROM public.soc_vrn_boards WHERE id='kvv:7000408') THEN RAISE EXCEPTION 'Parser changed live payload';END IF;
 IF md5(pg_get_functiondef('soc_vrn_private.tick()'::regprocedure))<>'efea03f306d52a3c2d151eb0cba0e83d' THEN RAISE EXCEPTION 'VRN function changed';END IF;
 IF (SELECT count(*) FROM cron.job WHERE jobid IN(2,3) AND active)<>2 THEN RAISE EXCEPTION 'Existing cron disabled';END IF;
 RAISE NOTICE 'PASS % KVV parser cases; live payload and VRN function unchanged',passed;
END $$;
