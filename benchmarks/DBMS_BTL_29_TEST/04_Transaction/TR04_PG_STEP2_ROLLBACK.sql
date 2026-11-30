-- Run after the expected error 23505 in SAME Query Tool session.
ROLLBACK;
SELECT stock_qty AS stock_should_be_10 FROM products WHERE product_id=1;
SELECT count(*) AS orders_should_be_zero FROM orders WHERE order_id=910000004;
SELECT count(*) AS items_should_be_zero FROM order_items WHERE order_item_id=910000004;
