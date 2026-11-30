-- IDX03 — so sánh index đơn và index ghép trên cùng điều kiện/lượng dữ liệu.
-- Chạy sau khi IDX01/IDX02 đã CLEANUP; không có index trùng do ứng dụng tạo.
-- Nếu muốn chụp plan từng giai đoạn, chọn riêng khối SELECT/EXPLAIN sau mỗi CREATE.
DO $$ BEGIN
 IF to_regclass('public.idx_lab_orders_customer_single') IS NOT NULL
 OR to_regclass('public.idx_lab_orders_customer_compound') IS NOT NULL THEN
  RAISE EXCEPTION 'IDX03: index LAB đã tồn tại; kiểm tra và chạy cleanup trước.';
 END IF;
END $$;
-- PHASE A: duy nhất index đơn trên customer_id
CREATE INDEX idx_lab_orders_customer_single ON public.orders(customer_id);
ANALYZE public.orders;
EXPLAIN (ANALYZE, BUFFERS)
SELECT order_id, customer_id, ordered_at FROM public.orders
WHERE customer_id=1883 AND ordered_at >= TIMESTAMPTZ '2024-01-01T00:00:00Z'
ORDER BY ordered_at DESC LIMIT 20;
SELECT pg_relation_size('public.idx_lab_orders_customer_single'::regclass) AS single_index_bytes;
-- PHASE B: bỏ index đơn, chỉ dùng index ghép
DROP INDEX public.idx_lab_orders_customer_single;
CREATE INDEX idx_lab_orders_customer_compound ON public.orders(customer_id, ordered_at DESC);
ANALYZE public.orders;
EXPLAIN (ANALYZE, BUFFERS)
SELECT order_id, customer_id, ordered_at FROM public.orders
WHERE customer_id=1883 AND ordered_at >= TIMESTAMPTZ '2024-01-01T00:00:00Z'
ORDER BY ordered_at DESC LIMIT 20;
SELECT pg_relation_size('public.idx_lab_orders_customer_compound'::regclass) AS compound_index_bytes;
-- Dọn riêng bằng IDX03_PG_CLEANUP.sql khi đã lưu số liệu.
