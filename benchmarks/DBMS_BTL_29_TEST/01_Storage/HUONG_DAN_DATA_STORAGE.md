# 01 — DATA STORAGE & MANAGEMENT — DS01, DS02, DS03, DS04

**Phạm vi:** Chapter 1–2. **Bắt đầu sau file `00_HUONG_DAN_NHAP_DU_LIEU_VA_LAB.md`**: hai DBMS đã có đúng 236.020 bản ghi gốc, LAB A/B=100. Trên pgAdmin dùng Query Tool của `dbms_sales_btl`; trên Compass vào `dbms_sales_btl` và mở **Open MongoDB shell (`>_`)**. Mở file `.sql` bằng pgAdmin → F5; file `.js` mở bằng trình soạn thảo, copy vào shell Compass → Enter.

| Test | PostgreSQL | MongoDB | Bằng chứng cần lưu |
|---|---|---|---|
| **DS01** Đếm và dung lượng | `01_PG_COUNTS_AND_SIZE.sql` | `01_MONGO_COUNTS_AND_SIZE.js` | 6 count, tổng data/index/total byte và MiB |
| **DS02** CRUD | `GUI_PG_01_INSERT.sql` → `GUI_PG_02_UPDATE.sql` → `GUI_PG_03_DELETE.sql` | `02_MONGO_CRUD.js` | 4 trạng thái INSERT → READ → UPDATE → DELETE, cuối cùng ID demo biến mất |
| **DS03** Page/storage engine | `DS03_PG_PAGE_STORAGE.sql` | `DS03_MONGO_STORAGE.js` | block_size PostgreSQL, ước lượng page, Mongo storageSize/indexSize |
| **DS04** FK và schema linh hoạt | `DS04_PG_FK_AND_JSONB.sql` | `DS04_MONGO_REFERENCES_FLEX.js` | FK vô hiệu bị PG từ chối, Mongo LAB chưa có validator vẫn nhận tham chiếu; JSONB vs document |

## DS01 — Đo đủ cả 6 thực thể, không bỏ sót index

1. pgAdmin: chạy `01_PG_COUNTS_AND_SIZE.sql`, lưu ảnh **counts** và bảng **data_bytes, index_bytes, total_bytes, total_mib**. Script có dòng **TỔNG 6 BẢNG** phía cuối.
2. Compass shell: chạy `01_MONGO_COUNTS_AND_SIZE.js`, lưu 6 dòng `name`, `count`, `logical_size_bytes`, `storage_bytes`, `index_bytes`, `total_bytes` và đối tượng `TOTAL_6_COLLECTIONS` cuối.
3. Kiểm đếm phải giống nhau: **20 + 5.000 + 1.000 + 50.000 + 150.000 + 30.000 = 236.020**. So sánh **PG `pg_total_relation_size`** với **Mongo `storageSize + totalIndexSize`**, đều là giá trị tại thời điểm đo. **Không so trực tiếp Mongo `size` với `pg_relation_size`** vì khác định nghĩa, và không khẳng định hai DBMS có cùng số index.
4. Ghi số byte thô vào mẫu CSV để tránh sai số làm tròn. Index khóa chính/UNIQUE của PG và `_id` của Mongo **vẫn tồn tại trước IDX01**, đây là bình thường.

**Cột số liệu:** PG `total_bytes`, Mongo `total_bytes`, `delta_bytes = Mongo - PG`, `delta_% = delta_bytes / Mongo × 100` (nếu lấy Mongo làm mốc, phải ghi rõ). Nếu số liệu sau reset khác lần trước, **không coi ngay là lỗi**: index, nén, thống kê và trạng thái lưu trữ có thể đã thay đổi.

## DS02 — CRUD trên customer ID 920000001

**PostgreSQL**, chạy từng file *tách biệt* để thấy trạng thái giữa các bước:

1. `GUI_PG_01_INSERT.sql`: phải trả về một hàng `customer_id=920000001`, `full_name='DEMO BEFORE'`.
2. `GUI_PG_02_UPDATE.sql`: phải thấy `full_name='DEMO AFTER'`.
3. `GUI_PG_03_DELETE.sql`: một hàng bị xóa, `demo_rows_remaining=0`.

**MongoDB**: chạy `02_MONGO_CRUD.js`, script in lần lượt INSERT, UPDATE, DELETE với `_id=920000001`. Có thể mở Compass → `customers` → **Documents** để quan sát nhưng script đã chạy nhanh nên cần chụp log shell; nếu muốn thao tác tay từng nút, làm lần lượt Insert Document → Edit → Delete với đúng ID và trường dữ liệu, đảm bảo dọn sạch.

**Quan hệ ID:** PG `customers.customer_id` tương ứng Mongo `customers._id`. **Không chạy hai bản CRUD trên cùng DBMS đồng thời** và không dùng ID demo cho website.

## DS03 — Page/block và thống kê lưu trữ

1. Chạy `DS03_PG_PAGE_STORAGE.sql`. Ghi `postgres_page_bytes` (lấy từ DBMS, không tự giả định), `table_bytes`, `index_bytes`, `approx_table_pages`.
2. Chạy `DS03_MONGO_STORAGE.js`. Ghi `logical_size_bytes`, `allocated_storage_bytes`, `index_bytes`.
3. So sánh *cách đo và cơ chế*, **không quy đổi số page của PostgreSQL thành số page MongoDB tương đương**. MongoDB dùng storage engine và nén khác, trường `storageSize` không đồng nghĩa số byte dữ liệu logic.
4. Nếu DS01 đã ghi số dung lượng thì DS03 bổ sung phân tích trang/khối, không cần lặp lại kết luận “DBMS nào nhỏ hơn”.

## DS04 — FK và dữ liệu linh hoạt

1. Đã chạy `01_PG_CREATE_LAB.sql` trong setup để bảng `btl_lab.customer_refs` có ràng buộc FK đến `public.customers`.
2. PG chạy `DS04_PG_FK_AND_JSONB.sql`: trong Messages có **`NOTICE: EXPECTED: PostgreSQL rejected orphan customer_id`**, `orphan_count_expected_0=0`; hai payload JSONB có cấu trúc khác nhau.
3. Mongo chạy `DS04_MONGO_REFERENCES_FLEX.js`: `orphanAccepted=1` trong **collection LAB không có schema validator**, hai document với fields linh hoạt; script tự xóa các document demo sau đó.
4. **Không kết luận MongoDB không thể kiểm tra dữ liệu**: Mongo hỗ trợ schema validation, nhưng **không có FK tự động giữa collection như ràng buộc tham chiếu PostgreSQL trong mô hình LAB này**. PostgreSQL cũng hỗ trợ dữ liệu linh hoạt qua JSONB.

## Kết thúc Data Storage

- Ghi đủ DS01–DS04 vào `00_MAU_GHI_KET_QUA_29_TEST.csv` (cột notes mô tả điều kiện đo).
- Xác nhận customer 920000001 còn 0 hàng/document. Không xóa index nào ở bước này.
- Chuyển sang `02_Indexing/HUONG_DAN_INDEXING.md`.

**Nguồn:** Slide Chapter 1–2 (records, blocking, file storage) và tài liệu chính thức: [PostgreSQL DB object size](https://www.postgresql.org/docs/18/functions-admin.html#FUNCTIONS-ADMIN-DBOBJECT), [MongoDB collStats](https://www.mongodb.com/docs/manual/reference/command/collStats/), [PostgreSQL JSON types](https://www.postgresql.org/docs/18/datatype-json.html), [MongoDB schema validation](https://www.mongodb.com/docs/manual/core/schema-validation/).
