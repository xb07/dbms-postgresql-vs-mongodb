-- Query Tool B, DIFFERENT CONNECTION. Should see 100, not 107.
SELECT pg_backend_pid() AS t2_pid,qty AS visible_qty FROM btl_lab.items WHERE id='A';
-- Return to Query Tool A and run TR06_PG_UNCOMMITTED_END_T1.sql.
