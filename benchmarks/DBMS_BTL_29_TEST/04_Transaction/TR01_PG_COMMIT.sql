-- TR01 COMMIT, expected stock 10->9, 1 order, 1 order_item.
-- Run only once until CLEANUP, on an isolated demo DB.
DO $$ BEGIN
 IF current_database()<>'dbms_sales_btl' THEN RAISE EXCEPTION 'Wrong DB'; END IF;
 IF (SELECT stock_qty FROM products WHERE product_id=1)<>10 THEN RAISE EXCEPTION 'Clean stock=10 required'; END IF;
 IF EXISTS(SELECT 1 FROM orders WHERE order_id=910000001) OR EXISTS(SELECT 1 FROM order_items WHERE order_item_id=910000001)
 THEN RAISE EXCEPTION 'TR01 reserved ID occupied'; END IF;
END $$;
BEGIN;
UPDATE products SET stock_qty=stock_qty-1 WHERE product_id=1 AND stock_qty>=1 RETURNING product_id,stock_qty;
INSERT INTO orders(order_id,customer_id,ordered_at,status,total_vnd)
VALUES (910000001,1,now(),'COMPLETED',100000);
INSERT INTO order_items(order_item_id,order_id,product_id,quantity,unit_price_vnd,line_total_vnd)
VALUES (910000001,910000001,1,1,100000,100000);
COMMIT;
SELECT stock_qty FROM products WHERE product_id=1;
SELECT order_id,total_vnd FROM orders WHERE order_id=910000001;
SELECT order_item_id,line_total_vnd FROM order_items WHERE order_item_id=910000001;
