-- QP01: PostgreSQL, Query Tool on dbms_sales_btl. Read-only.
SELECT order_id,
  to_char(ordered_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS') AS time,
  status,total_vnd
FROM orders WHERE customer_id=1883
ORDER BY ordered_at DESC,order_id DESC;
