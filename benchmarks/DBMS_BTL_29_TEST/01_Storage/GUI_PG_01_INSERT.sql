-- DS02 - BƯỚC 1: INSERT. Chạy trong pgAdmin Query Tool của dbms_sales_btl.
DO $$ BEGIN
 IF current_database() <> 'dbms_sales_btl' THEN RAISE EXCEPTION 'Wrong DB'; END IF;
 IF EXISTS (SELECT 1 FROM customers WHERE customer_id=920000001) THEN
   RAISE EXCEPTION 'Reserved ID 920000001 already exists: stop';
 END IF;
END $$;
INSERT INTO customers(customer_id,full_name,email,phone,city,created_at)
VALUES (920000001,'DEMO BEFORE','demo-manual-storage@example.test','0000000000','HCM',now())
RETURNING customer_id,full_name,email,city,created_at;
