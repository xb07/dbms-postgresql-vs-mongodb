-- Run in Query Tool A (same session that ran 01_PG_T1_BEGIN.sql).
ROLLBACK;
SELECT product_id,stock_qty FROM products WHERE product_id=1;
-- Expected final stock=10. No changes persisted.
