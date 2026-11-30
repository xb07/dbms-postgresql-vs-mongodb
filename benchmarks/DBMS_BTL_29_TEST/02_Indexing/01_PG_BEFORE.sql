-- IX01 BEFORE. Run in pgAdmin on dbms_sales_btl; ideally tier 50000.
-- Existing compound indexes would bias baseline. Inspect pg_indexes first.
SELECT indexname,indexdef FROM pg_indexes WHERE schemaname=current_schema() AND tablename='orders';
EXPLAIN (ANALYZE,BUFFERS)
SELECT order_id,customer_id,ordered_at,total_vnd FROM orders
WHERE customer_id=1883 AND ordered_at >= TIMESTAMPTZ '2024-01-01T00:00:00Z'
ORDER BY ordered_at DESC LIMIT 20;
SELECT COUNT(*) AS expected_matches FROM orders
WHERE customer_id=1883 AND ordered_at >= TIMESTAMPTZ '2024-01-01T00:00:00Z';
