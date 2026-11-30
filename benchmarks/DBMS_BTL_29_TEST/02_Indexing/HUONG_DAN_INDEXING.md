# 02 — INDEXING — IDX01, IDX02, IDX03, IDX04

**Phạm vi:** Chapter 3. Dữ liệu lịch sử `orders=50.000`, `products=1.000`; **mở đầu phần này khi không có index thí nghiệm `idx_demo_*`/`idx_lab_*` còn sót**. Không xóa index từ ứng dụng hoặc PRIMARY KEY/UNIQUE. Mở pgAdmin Query Tool và Compass shell của `dbms_sales_btl`.

**Điều kiện truy vấn IDX01/IDX02:** `customer_id=1883`, `ordered_at >= 2024-01-01 UTC`, `ORDER BY ordered_at DESC LIMIT 20`. PG có thể in `Seq Scan`, `Sort`, `Index Scan`; Mongo có thể có `COLLSCAN` hoặc `IXSCAN`, **kết quả thực tế tùy optimizer và index đang có**.

| Test | PostgreSQL | MongoDB | Cần ghi |
|---|---|---|---|
| **IDX01** BEFORE | `01_PG_BEFORE.sql` | `01_MONGO_BEFORE.js` | plan, `Buffers`, latency PG, `docsExamined`, `keysExamined`, `nReturned` Mongo |
| **IDX02** AFTER | `02_PG_CREATE_AND_AFTER.sql` | `02_MONGO_CREATE_AND_AFTER.js` | như IDX01 + kích thước index (nếu có) + kết quả cùng query |
| **IDX03** Single vs Compound | `IDX03_PG_SINGLE_VS_COMPOUND.sql` | `IDX03_MONGO_SINGLE_VS_COMPOUND.js` | plan/index dùng, số dòng trả về, số bản ghi đọc, thời gian |
| **IDX04** Hash/Equality | `IDX04_PG_HASH_EQUALITY.sql` | `IDX04_MONGO_HASH_EQUALITY.js` | equality và range, khả năng sử dụng HASH/hashed |

## Bước 0 — Chụp danh sách index BASELINE (bắt buộc)

**pgAdmin:**

```sql
SELECT indexname, indexdef FROM pg_indexes
WHERE schemaname='public' AND tablename='orders' ORDER BY indexname;
```

**Compass shell:**

```javascript
printjson(db.getSiblingDB('dbms_sales_btl').orders.getIndexes());
```

Nếu thấy `idx_demo_orders_customer_date`, `idx_lab_orders_customer_single`, `idx_lab_orders_customer_compound`, `idx_lab_orders_customer_hash` từ lần chạy cũ, dùng đúng các file `*_CLEANUP` bên dưới để xóa **chỉ index demo có tên tương ứng**. Nếu thấy index khác trên `customer_id`/`ordered_at`, dừng đánh giá “không có index thứ cấp” và ghi rõ baseline; không tự ý xóa index ứng dụng.

## IDX01 → IDX02 — BEFORE/AFTER

1. PG chạy `01_PG_BEFORE.sql`; chụp `EXPLAIN (ANALYZE, BUFFERS)` và `expected_matches`.
2. Mongo chạy `01_MONGO_BEFORE.js`; ghi `ms`, `returned`, `docsExamined`, `keysExamined` và `winningPlan`.
3. PG chạy `02_PG_CREATE_AND_AFTER.sql`, tạo index `idx_demo_orders_customer_date` → chạy lại **cùng truy vấn**, ghi số liệu và kích thước index.
4. Mongo chạy `02_MONGO_CREATE_AND_AFTER.js`, tạo index cùng khóa `{customer_id:1,ordered_at:-1}` → chạy lại truy vấn, ghi chỉ số.
5. Nếu có điều kiện, làm lại phép đo nhiều lượt ở cùng giai đoạn, phân biệt lần chạy làm nóng cache; không kết luận từ 1 thời gian đo.
6. **Sau khi lưu số liệu**, PG chạy `03_PG_CLEANUP.sql`, Mongo chạy `03_MONGO_CLEANUP.js`. Chụp danh sách index sau cleanup. IDX03 phải bắt đầu sau bước này.

**Không ép optimizer**: `CREATE INDEX` không bảo đảm engine luôn chọn index; nếu `Seq Scan/COLLSCAN` vẫn xuất hiện phải nêu điều kiện dữ liệu và kế hoạch thật. Điểm quan trọng là so access path và lượng dữ liệu xét, không chỉ “thời gian nhanh hơn”.

## IDX03 — Index đơn so với index ghép

1. PG chạy `IDX03_PG_SINGLE_VS_COMPOUND.sql`. File đã được chỉnh để **đo index đơn trước, DROP index đơn, rồi mới tạo và đo index ghép**, tránh trường hợp optimizer chọn index ghép cho cả hai phép đo. Trong Data Output/Query History, ghi lại **hai kết quả EXPLAIN riêng**, `single_index_bytes`, `compound_index_bytes`. Nếu pgAdmin không hiện cả hai plan khi chạy toàn bộ file, thực thi lần lượt từng khối đánh dấu `PHASE A` và `PHASE B` trong file.
2. Mongo chạy `IDX03_MONGO_SINGLE_VS_COMPOUND.js`. Script tạo cả hai index và dùng `.hint(name)` để **chỉ định index đo từng lần**; ghi `totalDocsExamined`, `totalKeysExamined`, `executionTimeMillis` của từng tên index. Hai kết quả phải trả về cùng tập bản ghi.
3. Sau khi lưu kết quả, PG chạy `IDX03_PG_CLEANUP.sql`, Mongo chạy `IDX03_MONGO_CLEANUP.js`.
4. Lưu ý cách thử khác nhau: PG thử lần lượt với mỗi index, Mongo dùng **hint**; vì vậy so sánh cơ chế/độ bao phủ điều kiện theo từng DBMS trước khi so thời gian hai DBMS.

## IDX04 — Index HASH và truy vấn equality/range

1. Chạy `IDX04_PG_HASH_EQUALITY.sql` để tạo PostgreSQL `USING HASH(customer_id)`, ghi plan của `customer_id=1883` và `customer_id BETWEEN 1883 AND 1890`.
2. Mongo chạy `IDX04_MONGO_HASH_EQUALITY.js`: tạo hashed index trên `customer_id`, `.hint()` **chỉ cho truy vấn equality**; truy vấn range dùng đường thực thi mặc định, không ép hashed index.
3. Quan sát hash/hashed phục vụ equality; **không kết luận index HASH ở hai DBMS có cùng cấu trúc hoặc cùng chi phí vật lý**. PG planner có thể vẫn dùng Seq Scan nếu lợi hơn.
4. PG `IDX04_PG_CLEANUP.sql`, Mongo `IDX04_MONGO_CLEANUP.js`.

## Mẫu dữ liệu cần ghi vào báo cáo

| Mã | DBMS | Phase/index | Returned | Docs/rows examined | Buffers | Time (ms) | Plan | Index size |
|---|---|---|---:|---:|---|---:|---|---:|
| IDX01 | PG/Mongo | before | | | | | | |
| IDX02 | PG/Mongo | after | | | | | | |
| IDX03 | PG/Mongo | single/compound | | | | | | |
| IDX04 | PG/Mongo | equality/range | | | | | | |

**Chú ý đơn vị:** `executionTimeMillis` Mongo và `Execution Time` PG không hoàn toàn cùng cơ chế đo; đếm key/doc/buffer là phép so sánh bổ trợ. Sau khi dọn hết index demo, mới chuyển `03_Query_Processing` để hạn chế biến động plan ngoài ý muốn.

**Nguồn:** Chapter 3 (single/multilevel index, B-tree/B+-tree, composite, hash); [PostgreSQL index types](https://www.postgresql.org/docs/18/indexes-types.html), [PostgreSQL EXPLAIN](https://www.postgresql.org/docs/18/using-explain.html), [MongoDB indexes](https://www.mongodb.com/docs/manual/indexes/), [MongoDB explain](https://www.mongodb.com/docs/manual/reference/explain-results/).
