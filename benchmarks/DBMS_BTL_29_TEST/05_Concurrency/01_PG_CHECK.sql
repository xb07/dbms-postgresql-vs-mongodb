-- Show AFTER a --keep-test-data concurrency run (5/20/50 threads).
SELECT product_id,stock_qty FROM products WHERE product_id=1;
SELECT COUNT(*) AS created_orders FROM orders WHERE order_id BETWEEN 900000001 AND 900000050;
SELECT COUNT(*) AS created_order_items FROM order_items WHERE order_item_id BETWEEN 900000001 AND 900000050;
SELECT MIN(order_id) AS min_demo_order,MAX(order_id) AS max_demo_order,
       SUM(total_vnd) AS demo_order_total_vnd
FROM orders WHERE order_id BETWEEN 900000001 AND 900000050;
-- EXPECTED for 20 or 50 threads: stock=0, 10 orders/items, 1,000,000 VND.
-- EXPECTED for 5 threads: stock=5, 5 orders/items, 500,000 VND.
