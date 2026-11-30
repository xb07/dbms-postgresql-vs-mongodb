-- Required BTL query type: SUBQUERY; choose customers with >=2 COMPLETED orders.
SELECT c.customer_id,c.full_name
FROM public.customers c
WHERE c.customer_id IN (
 SELECT o.customer_id FROM public.orders o WHERE o.status='COMPLETED'
 GROUP BY o.customer_id HAVING COUNT(*)>=2)
ORDER BY c.customer_id LIMIT 10;
EXPLAIN (ANALYZE, BUFFERS)
SELECT c.customer_id,c.full_name FROM public.customers c
WHERE c.customer_id IN (
 SELECT o.customer_id FROM public.orders o WHERE o.status='COMPLETED'
 GROUP BY o.customer_id HAVING COUNT(*)>=2)
ORDER BY c.customer_id LIMIT 10;
