-- Run in BOTH original tabs A and B after the deadlock; repeated ROLLBACK is safe.
ROLLBACK;
SELECT * FROM btl_lab.items WHERE id IN ('A','B') ORDER BY id;
-- Both A/B must remain 100 if neither session committed.
