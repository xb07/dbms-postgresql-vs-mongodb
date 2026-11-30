-- DS02 - BƯỚC 3: DELETE. Dọn bản ghi demo.
DELETE FROM customers
WHERE customer_id=920000001 AND email='demo-manual-storage@example.test'
RETURNING customer_id,full_name;
SELECT count(*) AS demo_rows_remaining FROM customers WHERE customer_id=920000001;
