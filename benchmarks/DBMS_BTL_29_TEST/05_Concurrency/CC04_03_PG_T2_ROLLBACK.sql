-- Run in Query Tool B. Also safe if pgAdmin already auto-rolled back on error.
ROLLBACK;
SELECT product_id,stock_qty FROM products WHERE product_id=1;
-- Should still see committed stock=10 while T1 is uncommitted.
