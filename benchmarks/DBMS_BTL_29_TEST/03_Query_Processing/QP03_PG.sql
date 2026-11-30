-- QP03: PostgreSQL, Query Tool on dbms_sales_btl. Read-only.
SELECT i.product_id,p.name,SUM(i.quantity)::bigint AS units_sold
FROM order_items i
JOIN orders o ON o.order_id=i.order_id
JOIN products p ON p.product_id=i.product_id
WHERE o.status='COMPLETED'
GROUP BY i.product_id,p.name
ORDER BY units_sold DESC,i.product_id ASC LIMIT 10;
