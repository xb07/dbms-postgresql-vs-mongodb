-- TAB B while TAB A waits for B; PostgreSQL should detect deadlock SQLSTATE 40P01.
UPDATE btl_lab.items SET qty=qty+1 WHERE id='A' RETURNING id,qty;
-- PostgreSQL chooses victim; don't assert T1 or T2 always fails.
-- Next execute CC05_PG_BOTH_ROLLBACK.sql in EACH tab independently.
