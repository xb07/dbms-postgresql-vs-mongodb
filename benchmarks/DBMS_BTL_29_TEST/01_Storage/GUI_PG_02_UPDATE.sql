-- DS02 - BƯỚC 2: UPDATE. Chỉ sửa bản ghi demo đã tạo.
UPDATE customers SET full_name='DEMO AFTER'
WHERE customer_id=920000001 AND email='demo-manual-storage@example.test'
RETURNING customer_id,full_name,email;
