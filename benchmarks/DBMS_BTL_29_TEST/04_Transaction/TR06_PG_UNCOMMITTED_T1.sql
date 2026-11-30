-- Query Tool A. Execute STEP 1, KEEP TRANSACTION OPEN.
BEGIN;
UPDATE btl_lab.items SET qty=qty+7 WHERE id='A' RETURNING id,qty;
-- DO NOT COMMIT. Go run TR06_PG_UNCOMMITTED_T2.sql in Query Tool B.
