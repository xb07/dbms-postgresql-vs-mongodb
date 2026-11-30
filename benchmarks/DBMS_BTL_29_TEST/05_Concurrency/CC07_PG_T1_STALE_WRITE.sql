-- TAB A: stale client-calculated literal overwrites T2's +10.
UPDATE btl_lab.items SET qty=99 WHERE id='A' RETURNING qty;
COMMIT;
-- Expected 99, not 109: demonstration of unsafe application logic.
SELECT qty AS observed_lost_update_99 FROM btl_lab.items WHERE id='A';
-- Then reset A=100 from a new Tab before atomic fix.
