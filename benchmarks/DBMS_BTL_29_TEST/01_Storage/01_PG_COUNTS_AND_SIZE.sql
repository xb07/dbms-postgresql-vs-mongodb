-- DEMO 01 / Data Storage & Management: pgAdmin Query Tool, DB: dbms_sales_btl
-- Read-only; run whole script. Source: dataset_btl.zip schema.sql.
SELECT current_database() AS database_name, version() AS postgres_version;
SELECT 'categories' AS table_name, COUNT(*) AS records FROM categories
UNION ALL SELECT 'customers', COUNT(*) FROM customers
UNION ALL SELECT 'products', COUNT(*) FROM products
UNION ALL SELECT 'orders', COUNT(*) FROM orders
UNION ALL SELECT 'order_items', COUNT(*) FROM order_items
UNION ALL SELECT 'stock_movements', COUNT(*) FROM stock_movements;
SELECT c.relname AS table_name,
       pg_relation_size(c.oid) AS data_bytes,
       pg_indexes_size(c.oid) AS index_bytes,
       pg_total_relation_size(c.oid) AS total_bytes,
       ROUND(pg_total_relation_size(c.oid)::numeric / 1048576,3) AS total_mib
FROM pg_class c
JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname=current_schema() AND c.relkind='r'
AND c.relname IN ('categories','customers','products','orders','order_items','stock_movements')
ORDER BY c.relname;
-- PostgreSQL constraints vs MongoDB references: FK are database-enforced in PostgreSQL.
SELECT tc.table_name, tc.constraint_name, tc.constraint_type
FROM information_schema.table_constraints tc
WHERE tc.table_schema=current_schema() AND tc.table_name IN
 ('categories','customers','products','orders','order_items','stock_movements')
ORDER BY tc.table_name, tc.constraint_type;

-- TONG SO BYTE 6 BANG: dung cho bang so sanh bao cao, khong lam tron.
SELECT SUM(pg_relation_size(c.oid)) AS data_bytes,
       SUM(pg_indexes_size(c.oid)) AS index_bytes,
       SUM(pg_total_relation_size(c.oid)) AS total_bytes,
       ROUND(SUM(pg_total_relation_size(c.oid))::numeric/1048576,3) AS total_mib
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname='public' AND c.relkind='r' AND c.relname IN
 ('categories','customers','products','orders','order_items','stock_movements');
