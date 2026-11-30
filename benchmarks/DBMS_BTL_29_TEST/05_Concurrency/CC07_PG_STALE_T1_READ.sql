-- TAB A: application-style read-modify-write at READ COMMITTED.
-- Reads 100. App caches intended new value 99; don't write yet.
BEGIN ISOLATION LEVEL READ COMMITTED;
SELECT qty AS cached_100 FROM btl_lab.items WHERE id='A';
-- Run CC07_PG_T2_WRITE.sql in TAB B next.
