-- Query Tool A (same connection as TR06_PG_UNCOMMITTED_T1.sql)
ROLLBACK;
SELECT qty AS expected_100 FROM btl_lab.items WHERE id='A';
