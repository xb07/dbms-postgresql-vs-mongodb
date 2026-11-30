-- QP08 setup: customer with no order, so LEFT JOIN shows NULL-side row.
-- Uses 920000008, different from DS02. Run in dbms_sales_btl.
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM public.customers WHERE customer_id=920000008)
 THEN RAISE EXCEPTION 'QP08 reserved ID already exists; do not overwrite';
 END IF;
END $$;
INSERT INTO public.customers(customer_id,full_name,email,phone,city,created_at)
VALUES(920000008,'BTL QP08 NO ORDER','btl-qp08-no-order@example.test','0000000000','HCM',TIMESTAMPTZ '2024-01-01 00:00:00+00');
SELECT customer_id,full_name FROM public.customers WHERE customer_id=920000008;
