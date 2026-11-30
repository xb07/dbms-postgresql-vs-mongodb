-- TR02 voluntary ROLLBACK; require clean stock=10 (run CLEANUP after TR01).
DO $$ BEGIN
 IF (SELECT stock_qty FROM products WHERE product_id=1)<>10 THEN RAISE EXCEPTION 'Clean stock 10 required'; END IF;
 IF EXISTS(SELECT 1 FROM orders WHERE order_id=910000002) THEN RAISE EXCEPTION 'TR02 ID occupied'; END IF;
END $$;
BEGIN;
UPDATE products SET stock_qty=stock_qty-1 WHERE product_id=1 AND stock_qty>=1;
INSERT INTO orders(order_id,customer_id,ordered_at,status,total_vnd)
VALUES (910000002,1,now(),'COMPLETED',100000);
INSERT INTO order_items(order_item_id,order_id,product_id,quantity,unit_price_vnd,line_total_vnd)
VALUES (910000002,910000002,1,1,100000,100000);
SELECT 'inside_tx' AS phase,stock_qty FROM products WHERE product_id=1;
ROLLBACK;
SELECT 'after_rollback' AS phase,stock_qty FROM products WHERE product_id=1;
SELECT count(*) AS orders_should_be_zero FROM orders WHERE order_id=910000002;
SELECT count(*) AS items_should_be_zero FROM order_items WHERE order_item_id=910000002;
