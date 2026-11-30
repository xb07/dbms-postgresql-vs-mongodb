-- TR03: product 2 stock=0, conditional update modifies zero rows.
BEGIN;
SELECT product_id,stock_qty FROM products WHERE product_id=2;
UPDATE products SET stock_qty=stock_qty-1 WHERE product_id=2 AND stock_qty>=1 RETURNING product_id;
-- No INSERT occurs when UPDATE returns no rows.
ROLLBACK;
SELECT product_id,stock_qty FROM products WHERE product_id=2;
SELECT count(*) AS no_tr03_order FROM orders WHERE order_id=910000003;
