-- CC04, pgAdmin Query Tool A ONLY. Keep this tab/connection open.
-- Do not execute any COMMIT or ROLLBACK until Query Tool B has attempted its UPDATE.
BEGIN;
DO $$ BEGIN
  IF current_database() <> 'dbms_sales_btl' THEN
    RAISE EXCEPTION 'Wrong database';
  END IF;
  IF (SELECT stock_qty FROM products WHERE product_id=1) IS DISTINCT FROM 10 THEN
    RAISE EXCEPTION 'Expected stock_qty=10; reset previous demos first';
  END IF;
END $$;
UPDATE products
SET stock_qty = stock_qty - 1
WHERE product_id = 1 AND stock_qty >= 1
RETURNING product_id, stock_qty;
-- Expect: stock_qty=9 IN T1 (UNCOMMITTED).
-- STOP HERE. Do not COMMIT. Go to Query Tool B.
