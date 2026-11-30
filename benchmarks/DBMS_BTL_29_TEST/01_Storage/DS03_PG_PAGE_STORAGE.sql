-- DS03: Internal pages (not comparable 1:1 to MongoDB storage engine).
SELECT current_setting('block_size')::integer AS postgres_page_bytes;
SELECT c.relname AS relation_name,
       pg_relation_size(c.oid) AS table_bytes,
       pg_indexes_size(c.oid) AS index_bytes,
       CEIL(pg_relation_size(c.oid)::numeric / current_setting('block_size')::integer) AS approx_table_pages,
       pg_total_relation_size(c.oid) AS table_toast_indexes_bytes
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname='public' AND c.relkind='r'
 AND c.relname IN ('categories','customers','products','orders','order_items','stock_movements')
ORDER BY c.relname;
SELECT 'orders' AS name,pg_relation_size('public.orders') AS physical_table_bytes;
