-- AFTER psql restore file. Should be BACKUP_BASELINE.
SELECT * FROM btl_lab.recovery_demo WHERE event_id='BTL_RC01';
