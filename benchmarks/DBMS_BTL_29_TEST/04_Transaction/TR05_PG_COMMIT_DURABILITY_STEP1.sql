-- Tab A. Commit event, then verify in DIFFERENT Query Tool B (STEP2).
BEGIN;
INSERT INTO btl_lab.tx_events(event_id,note) VALUES('BTL_TR05','committed example')
ON CONFLICT(event_id) DO UPDATE SET note=EXCLUDED.note;
COMMIT;
SELECT event_id,note FROM btl_lab.tx_events WHERE event_id='BTL_TR05';
