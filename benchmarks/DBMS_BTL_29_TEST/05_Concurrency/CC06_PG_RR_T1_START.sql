-- REPEATABLE READ: TAB A; separate run after reset. First read sees 100.
BEGIN ISOLATION LEVEL REPEATABLE READ;
SELECT qty AS first_read_100 FROM btl_lab.items WHERE id='A';
-- Tab B runs CC06_PG_T2_UPDATE_COMMIT.sql.
