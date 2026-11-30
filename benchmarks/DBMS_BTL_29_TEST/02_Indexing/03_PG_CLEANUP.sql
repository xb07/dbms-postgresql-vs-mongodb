-- Remove ONLY the dedicated index created for this demo.
DROP INDEX IF EXISTS idx_demo_orders_customer_date;
SELECT indexname,indexdef FROM pg_indexes WHERE schemaname=current_schema() AND tablename='orders';
