-- Composite AND with OR; indexed or non-indexed optimizer choice may vary.
SELECT order_id,customer_id,status,total_vnd FROM public.orders
WHERE status='COMPLETED' AND (total_vnd>=10000000 OR customer_id=1883)
ORDER BY order_id LIMIT 20;
