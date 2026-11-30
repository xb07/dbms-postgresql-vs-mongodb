-- QP05: actual plan vs altered planner options. All are READ-ONLY.
EXPLAIN (ANALYZE, BUFFERS, VERBOSE) SELECT o.status, COUNT(*)::bigint AS item_count
FROM public.order_items oi JOIN public.orders o ON o.order_id=oi.order_id
WHERE oi.order_item_id BETWEEN 1 AND 1000
GROUP BY o.status ORDER BY o.status;
-- OPTIONS change only for THIS transaction; not a statement that algorithms always differ.
BEGIN;
SET LOCAL enable_hashjoin = off;
EXPLAIN (ANALYZE, BUFFERS, VERBOSE) SELECT o.status, COUNT(*)::bigint AS item_count
FROM public.order_items oi JOIN public.orders o ON o.order_id=oi.order_id
WHERE oi.order_item_id BETWEEN 1 AND 1000
GROUP BY o.status ORDER BY o.status;
SET LOCAL enable_mergejoin = off;
EXPLAIN (ANALYZE, BUFFERS, VERBOSE) SELECT o.status, COUNT(*)::bigint AS item_count
FROM public.order_items oi JOIN public.orders o ON o.order_id=oi.order_id
WHERE oi.order_item_id BETWEEN 1 AND 1000
GROUP BY o.status ORDER BY o.status;
ROLLBACK;
-- Verify returned rows (the plan above executes but does not show data).
SELECT o.status, COUNT(*)::bigint AS item_count
FROM public.order_items oi JOIN public.orders o ON o.order_id=oi.order_id
WHERE oi.order_item_id BETWEEN 1 AND 1000
GROUP BY o.status ORDER BY o.status;
