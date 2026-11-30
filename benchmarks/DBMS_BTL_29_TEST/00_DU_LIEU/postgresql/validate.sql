SELECT 'categories' AS entity, COUNT(*) AS n FROM categories
UNION ALL SELECT 'products', COUNT(*) FROM products
UNION ALL SELECT 'customers', COUNT(*) FROM customers
UNION ALL SELECT 'orders', COUNT(*) FROM orders
UNION ALL SELECT 'order_items', COUNT(*) FROM order_items
UNION ALL SELECT 'stock_movements', COUNT(*) FROM stock_movements;

-- Phải trả về 0 (trùng khác với tổng đơn hàng):
SELECT COUNT(*) AS incorrect_order_totals
FROM orders o
JOIN (SELECT order_id, SUM(line_total_vnd) AS subtotal FROM order_items GROUP BY order_id) i USING (order_id)
WHERE o.total_vnd <> i.subtotal;
-- Phải trả về 0: chi tiết hàng sai giá sản phẩm snapshot ban đầu:
SELECT COUNT(*) AS incorrect_line_totals
FROM order_items WHERE line_total_vnd <> quantity * unit_price_vnd;
-- Hàng 1 = 10, hàng 2 = 0:
SELECT product_id, sku, stock_qty FROM products WHERE product_id IN (1, 2) ORDER BY product_id;
