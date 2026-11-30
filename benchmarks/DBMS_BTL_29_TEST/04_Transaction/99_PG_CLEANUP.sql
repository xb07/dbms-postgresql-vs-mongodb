-- CLEANUP for demo-only reserved TR01-TR04 records; uses strict ownership checks.
-- Does not affect original order IDs 1..50000. Run after TR01 before TR02.
BEGIN;
DO $$ BEGIN
 IF current_database()<>'dbms_sales_btl' THEN RAISE EXCEPTION 'Wrong database'; END IF;
 IF EXISTS (SELECT 1 FROM orders WHERE order_id BETWEEN 910000001 AND 910000004
            AND (customer_id<>1 OR status<>'COMPLETED' OR total_vnd<>100000))
    OR EXISTS (SELECT 1 FROM order_items WHERE order_item_id BETWEEN 910000001 AND 910000004
            AND (product_id<>1 OR quantity<>1 OR unit_price_vnd<>100000 OR line_total_vnd<>100000))
 THEN RAISE EXCEPTION 'Unknown records in reserved range. Refuse cleanup'; END IF;
 IF EXISTS (SELECT 1 FROM order_items WHERE order_id BETWEEN 910000001 AND 910000004
      AND order_item_id NOT BETWEEN 910000001 AND 910000004)
 THEN RAISE EXCEPTION 'Unexpected child records; refuse cleanup'; END IF;
END $$;
DELETE FROM order_items WHERE order_item_id BETWEEN 910000001 AND 910000004;
DELETE FROM orders WHERE order_id BETWEEN 910000001 AND 910000004;
UPDATE products SET stock_qty=10 WHERE product_id=1 AND sku='SKU000001' AND price_vnd=100000;
UPDATE products SET stock_qty=0 WHERE product_id=2 AND sku='SKU000002';
COMMIT;
SELECT product_id,stock_qty FROM products WHERE product_id IN (1,2) ORDER BY product_id;
