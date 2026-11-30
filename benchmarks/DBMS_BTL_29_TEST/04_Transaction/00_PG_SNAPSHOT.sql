-- Read-only before/after TR01-TR04.
SELECT product_id,sku,price_vnd,stock_qty FROM products WHERE product_id IN(1,2) ORDER BY product_id;
SELECT order_id,customer_id,status,total_vnd FROM orders WHERE order_id BETWEEN 910000001 AND 910000004 ORDER BY order_id;
SELECT order_item_id,order_id,product_id,quantity,line_total_vnd FROM order_items WHERE order_item_id BETWEEN 910000001 AND 910000004 ORDER BY order_item_id;
