-- Clean only the reserved synthetic customer. Must not have any order.
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM public.customers WHERE customer_id=920000008
 AND email<>'btl-qp08-no-order@example.test') THEN
  RAISE EXCEPTION 'QP08 reserved id is not ours'; END IF;
 IF EXISTS(SELECT 1 FROM public.orders WHERE customer_id=920000008) THEN
  RAISE EXCEPTION 'QP08 demo customer has orders; stop'; END IF;
END $$;
DELETE FROM public.customers WHERE customer_id=920000008
 AND email='btl-qp08-no-order@example.test';
SELECT count(*) AS remaining_demo_customers FROM public.customers WHERE customer_id=920000008;
