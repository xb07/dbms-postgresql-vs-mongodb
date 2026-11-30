# 06 — RECOVERY (THAM KHẢO / BONUS) — RC01

**Đây là phần thứ sáu trong hệ thống hướng dẫn, nhưng không thuộc 29 test chính.** Assignment HK261 nêu năm chủ đề chính là Storage, Indexing, Query Processing, Transaction, Concurrency Control; Recovery Chương 7 có thể thêm để làm phần so sánh mở rộng. Nếu chưa cần RC01, có thể bỏ qua toàn bộ thư mục mà không ảnh hưởng 29 test.

**Mục tiêu RC01:** minh họa **logical backup/restore một bảng/collection LAB**, không phải thử nghiệm mất điện, WAL/ARIES nội bộ, crash recovery hay so sánh trực tiếp kích thước bản dump như dung lượng DBMS.

**Dụng cụ:** pgAdmin + `pg_dump`/`psql` (PostgreSQL CLI), Compass + `mongodump`/`mongorestore` (MongoDB Database Tools). Cần có LAB đã khởi tạo, nhất là `btl_lab.recovery_demo` và `btl_lab_recovery` có khóa `BTL_RC01` với giá trị `BACKUP_BASELINE`.

## RC01 — PostgreSQL

1. pgAdmin Query Tool của `dbms_sales_btl`: chạy `RC01_PG_CREATE_ONLY.sql`. Xác nhận hàng `event_id='BTL_RC01'`, `value_text='BACKUP_BASELINE'`.
2. PowerShell tại **thư mục gốc ZIP đã giải nén**, sao lưu **duy nhất bảng LAB**:

```powershell
pg_dump -h localhost -p 5432 -U postgres -d dbms_sales_btl --data-only --inserts --table=btl_lab.recovery_demo --file="rc01_pg_backup.sql"
```

3. Kiểm tra `rc01_pg_backup.sql` tồn tại và **không rỗng**, đọc bằng Notepad xem có INSERT đúng bảng LAB, sau đó **mới chạy** `RC01_PG_DELETE.sql` trong pgAdmin để xóa hàng thử nghiệm. Lưu ảnh trạng thái “đã xóa”.
4. Khôi phục bằng PowerShell:

```powershell
psql -h localhost -p 5432 -U postgres -d dbms_sales_btl -v ON_ERROR_STOP=1 -f "rc01_pg_backup.sql"
```

5. pgAdmin chạy `RC01_PG_VERIFY.sql`, xác nhận trở lại `BTL_RC01=BACKUP_BASELINE`, lưu ảnh khôi phục.

## RC01 — MongoDB

1. Compass vào `dbms_sales_btl` → `btl_lab_recovery`; xác nhận `_id:'BTL_RC01', value_text:'BACKUP_BASELINE'`.
2. PowerShell tại thư mục gốc:

```powershell
mongodump --uri="mongodb://localhost:27017/?replicaSet=rs0" --db=dbms_sales_btl --collection=btl_lab_recovery --out="rc01_mongo_dump"
```

3. Kiểm tra có file `rc01_mongo_dump/dbms_sales_btl/btl_lab_recovery.bson` và không rỗng; **sau đó** chạy `RC01_MONGO_DELETE.js` trong Compass shell để xóa document thử nghiệm.
4. Khôi phục **duy nhất collection LAB**:

```powershell
mongorestore --uri="mongodb://localhost:27017/?replicaSet=rs0" --db=dbms_sales_btl --collection=btl_lab_recovery --drop "rc01_mongo_dump/dbms_sales_btl/btl_lab_recovery.bson"
```

5. Chạy `RC01_MONGO_VERIFY.js` trong Compass. Mong đợi document `BTL_RC01` xuất hiện lại.

**Cảnh báo:** `mongorestore --drop` chỉ an toàn vì lệnh ở đây chỉ định collection `btl_lab_recovery`; **không dùng `--drop` với toàn bộ `dbms_sales_btl`**. Không tạo crash bằng cách tắt máy hoặc kill server khi đang làm BTL.

## Ghi báo cáo

| Đầu mục | PostgreSQL | MongoDB |
|---|---|---|
| Đối tượng backup | `btl_lab.recovery_demo` | `btl_lab_recovery` |
| Công cụ | `pg_dump`, `psql` | `mongodump`, `mongorestore` |
| Kiểu dữ liệu backup | SQL INSERT text | BSON dump |
| Sau xóa | 0 hàng demo | 0 document demo |
| Sau restore | 1 hàng đúng giá trị | 1 document đúng giá trị |
| Độ tin cậy | Chụp lệnh + validate lại nội dung | Chụp lệnh + validate lại nội dung |

Đặt tên là **RC01 – logical backup/restore**. Chương 7 trình bày WAL, Undo/Redo, Checkpoint, ARIES; **thí nghiệm này không chứng minh các bước thuật toán đó đã chạy bên trong DBMS**.

**Nguồn:** Chapter 7 – Database Recovery Techniques (slide 3–29), [PostgreSQL pg_dump](https://www.postgresql.org/docs/18/app-pgdump.html), [MongoDB mongodump](https://www.mongodb.com/docs/database-tools/mongodump/), [MongoDB mongorestore](https://www.mongodb.com/docs/database-tools/mongorestore/).
