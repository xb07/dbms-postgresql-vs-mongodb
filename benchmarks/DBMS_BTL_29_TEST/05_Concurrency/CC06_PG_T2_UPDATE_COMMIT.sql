-- TAB B; distinct backend PID from TAB A.
BEGIN;
UPDATE btl_lab.items SET qty=qty+1 WHERE id='A' RETURNING qty;
COMMIT;
-- Return to TAB A: CC06_PG_T1_SECOND_READ.sql
