-- TAB A after A is locked and TAB B holds B.
-- This query WILL WAIT, Query Tool may show executing.
UPDATE btl_lab.items SET qty=qty+1 WHERE id='B' RETURNING id,qty;
-- While this waits run CC05_PG_T2_WAIT_A.sql in TAB B.
