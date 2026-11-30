-- IX01 AFTER. Dedicated index name, separate from member baseline index.
CREATE INDEX IF NOT EXISTS idx_demo_orders_customer_date
ON orders(customer_id,ordered_at DESC);
ANALYZE orders;
EXPLAIN (ANALYZE,BUFFERS)
SELECT order_id,customer_id,ordered_at,total_vnd FROM orders
WHERE customer_id=1883 AND ordered_at >= TIMESTAMPTZ '2024-01-01T00:00:00Z'
ORDER BY ordered_at DESC LIMIT 20;
SELECT pg_size_pretty(pg_relation_size('idx_demo_orders_customer_date'::regclass)) AS demo_index_size;
