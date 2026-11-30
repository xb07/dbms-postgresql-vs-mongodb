-- READ ONLY: Open in pgAdmin Query Tool on dbms_sales_btl.
SELECT current_database() AS db, current_user AS db_user, version() AS server_version;
SELECT (SELECT COUNT(*) FROM categories) AS categories,
       (SELECT COUNT(*) FROM customers) AS customers,
       (SELECT COUNT(*) FROM products) AS products,
       (SELECT COUNT(*) FROM orders WHERE order_id<900000000) AS history_orders,
       (SELECT COUNT(*) FROM order_items WHERE order_item_id<900000000) AS history_items,
       (SELECT COUNT(*) FROM stock_movements) AS stock_movements;
SELECT product_id,sku,stock_qty,price_vnd FROM products WHERE product_id IN(1,2) ORDER BY product_id;
SELECT 'TR' AS test_region, COUNT(*) AS existing_test_orders FROM orders WHERE order_id BETWEEN 910000001 AND 910000004
UNION ALL SELECT 'CC',COUNT(*) FROM orders WHERE order_id BETWEEN 900000001 AND 900000050;
SELECT indexname,indexdef FROM pg_indexes WHERE schemaname=current_schema() AND tablename='orders';
