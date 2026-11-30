-- AFTER successful pg_dump backup file exists on disk.
DELETE FROM btl_lab.recovery_demo WHERE event_id='BTL_RC01';
SELECT COUNT(*) AS expected_0 FROM btl_lab.recovery_demo WHERE event_id='BTL_RC01';
