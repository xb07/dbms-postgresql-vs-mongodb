-- CC04, pgAdmin Query Tool B (a DIFFERENT connection from Query Tool A).
-- Execute while T1 is still open. T2 should wait up to ~20 seconds, then lock_timeout.
-- This is deliberate; a lock_timeout is not evidence of lost data.
BEGIN;
SET LOCAL lock_timeout = '20s';
UPDATE products
SET stock_qty = stock_qty - 1
WHERE product_id = 1 AND stock_qty >= 1
RETURNING product_id, stock_qty;
-- Expected: ERROR: canceling statement due to lock timeout (SQLSTATE 55P03).
-- If UPDATE succeeds immediately, T1 is not holding the lock: STOP and investigate.
-- Next run 03_PG_T2_ROLLBACK.sql in THIS SAME Query Tool B.
