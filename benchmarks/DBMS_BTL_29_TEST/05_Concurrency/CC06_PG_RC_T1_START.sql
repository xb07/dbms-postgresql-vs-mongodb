-- READ COMMITTED: TAB A; T1 reads qty=100, stays open.
BEGIN ISOLATION LEVEL READ COMMITTED;
SELECT qty AS first_read_100 FROM btl_lab.items WHERE id='A';
-- Tab B runs CC06_PG_T2_UPDATE_COMMIT.sql.
