-- QP08: LEFT JOIN with explicit no-order customer 920000008 created by SETUP.
SELECT c.customer_id,c.full_name,COUNT(o.order_id)::bigint AS orders_total
FROM public.customers c LEFT JOIN public.orders o ON o.customer_id=c.customer_id
WHERE c.customer_id BETWEEN 1 AND 25 OR c.customer_id=920000008
GROUP BY c.customer_id,c.full_name ORDER BY c.customer_id;
-- Expect one row customer_id=920000008 with orders_total=0.
