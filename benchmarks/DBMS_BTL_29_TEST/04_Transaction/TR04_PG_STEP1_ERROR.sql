-- TR04: INTENTIONAL SQL ERROR, DO NOT include COMMIT.
-- Run this file first; expected duplicate primary key error 23505.
-- Then run TR04_PG_STEP2_ROLLBACK.sql in SAME pgAdmin Query Tool connection.
-- Clean stock=10 and unused reserved ID required.
DO $$ BEGIN
 IF (SELECT stock_qty FROM products WHERE product_id=1)<>10 THEN RAISE EXCEPTION 'Stock must be 10'; END IF;
 IF EXISTS(SELECT 1 FROM orders WHERE order_id=910000004) THEN RAISE EXCEPTION 'Reserved order ID occupied'; END IF;
END $$;
BEGIN;
UPDATE products SET stock_qty=stock_qty-1 WHERE product_id=1 AND stock_qty>=1;
INSERT INTO orders(order_id,customer_id,ordered_at,status,total_vnd)
VALUES (910000004,1,now(),'COMPLETED',100000);
-- The second INSERT deliberately violates orders PK and aborts the transaction.
INSERT INTO orders(order_id,customer_id,ordered_at,status,total_vnd)
VALUES (910000004,1,now(),'COMPLETED',100000);
