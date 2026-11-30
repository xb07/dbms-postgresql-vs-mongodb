-- TAB A, connection 1. Must be distinct from TAB B.
BEGIN;
UPDATE btl_lab.items SET qty=qty+1 WHERE id='A' RETURNING id,qty;
-- KEEP OPEN. Run CC05_PG_T2_LOCK_B.sql in TAB B.
