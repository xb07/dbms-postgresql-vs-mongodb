-- READ ONLY. Open in pgAdmin Query Tool connected to dbms_sales_btl.
SELECT current_database() AS db_name, product_id, stock_qty
FROM products WHERE product_id = 1;
-- Expected: dbms_sales_btl, product_id 1, stock_qty 10.
-- If stock_qty != 10, stop. Complete CC/Transaction cleanup first.
