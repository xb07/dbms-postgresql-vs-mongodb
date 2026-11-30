-- TAB B, connection 2.
BEGIN;
UPDATE btl_lab.items SET qty=qty+1 WHERE id='B' RETURNING id,qty;
-- KEEP OPEN. Run CC05_PG_T1_WAIT_B.sql in TAB A next.
