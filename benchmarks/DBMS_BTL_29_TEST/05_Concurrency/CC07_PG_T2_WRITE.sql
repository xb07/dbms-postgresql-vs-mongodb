-- TAB B: another purchase/restock changes from 100 to 110 then commits.
UPDATE btl_lab.items SET qty=qty+10 WHERE id='A' RETURNING qty;
-- Tab A then CC07_PG_T1_STALE_WRITE.sql (sets 99 from OLD read).
