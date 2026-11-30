-- Hash index supports equality, not range; planner may still choose seq scan.
DO $$BEGIN IF to_regclass('public.idx_lab_orders_customer_hash') IS NOT NULL
 THEN RAISE EXCEPTION 'Lab hash index already exists'; END IF;END $$;
CREATE INDEX idx_lab_orders_customer_hash ON public.orders USING HASH(customer_id);
ANALYZE public.orders;
EXPLAIN (ANALYZE, BUFFERS) SELECT COUNT(*) FROM public.orders WHERE customer_id=1883;
EXPLAIN (ANALYZE, BUFFERS) SELECT COUNT(*) FROM public.orders WHERE customer_id BETWEEN 1883 AND 1890;
SELECT indexname,indexdef FROM pg_indexes WHERE indexname='idx_lab_orders_customer_hash';
