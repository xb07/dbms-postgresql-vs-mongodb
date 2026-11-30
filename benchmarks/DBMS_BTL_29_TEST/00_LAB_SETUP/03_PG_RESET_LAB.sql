-- NEVER run while a demo transaction holds a lock. Affects only lab schema records.
UPDATE btl_lab.items SET qty=100 WHERE id IN ('A','B');
DELETE FROM btl_lab.customer_refs WHERE ref_id LIKE 'BTL_%';
DELETE FROM btl_lab.documents WHERE doc_id LIKE 'BTL_%';
DELETE FROM btl_lab.tx_events WHERE event_id LIKE 'BTL_%';
INSERT INTO btl_lab.recovery_demo(event_id,value_text) VALUES('BTL_RC01','BACKUP_BASELINE')
ON CONFLICT(event_id) DO UPDATE SET value_text='BACKUP_BASELINE';
SELECT * FROM btl_lab.items ORDER BY id;
