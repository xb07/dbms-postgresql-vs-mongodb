-- TAB A, same transaction as initial read.
-- READ COMMITTED => 101; REPEATABLE READ => 100.
SELECT qty AS second_read FROM btl_lab.items WHERE id='A';
ROLLBACK;
-- Then reset A to 100 from a different session (not while any TX open).
