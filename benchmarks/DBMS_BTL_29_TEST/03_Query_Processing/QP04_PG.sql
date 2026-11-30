-- QP04: PostgreSQL, Query Tool on dbms_sales_btl. Read-only.
SELECT c.customer_id,c.full_name,c.city,
 SUM(o.total_vnd)::bigint AS total_spent_vnd,
 COUNT(o.order_id)::bigint AS order_count
FROM orders o JOIN customers c ON c.customer_id=o.customer_id
WHERE o.status='COMPLETED'
GROUP BY c.customer_id,c.full_name,c.city
ORDER BY total_spent_vnd DESC,c.customer_id ASC LIMIT 10;
