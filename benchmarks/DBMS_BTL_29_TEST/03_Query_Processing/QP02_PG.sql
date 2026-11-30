-- QP02: PostgreSQL, Query Tool on dbms_sales_btl. Read-only.
SELECT to_char(ordered_at AT TIME ZONE 'UTC','YYYY-MM') AS month,
 COUNT(*)::bigint AS order_count,COALESCE(SUM(total_vnd),0)::bigint AS revenue_vnd
FROM orders WHERE status='COMPLETED'
GROUP BY 1 ORDER BY 1;
