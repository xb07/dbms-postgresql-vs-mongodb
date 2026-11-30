# 00 — NHẬP DỮ LIỆU, KIỂM TRA BASELINE VÀ THIẾT LẬP LAB

**Đọc file này trước sáu hướng dẫn còn lại.** Bộ này phục vụ **lấy số liệu báo cáo** bằng pgAdmin 4 (PostgreSQL 18), MongoDB Compass (MongoDB 8 / replica set `rs0`) và Python (chỉ CC01–CC03). **Không có BAT, không có bộ điều phối tự động 29 test.** 29 test chính = DS01–04 + IDX01–04 + QP01–08 + TR01–06 + CC01–07. RC01 Recovery là bài tùy chọn, không tính vào 29 test.

## A. Cấu trúc & thứ tự chạy

- `00_DU_LIEU/`: dữ liệu gốc **mức 50.000 đơn**, sáu CSV cho PostgreSQL, sáu JSONL cho MongoDB, `manifest.json`, `SHA256_50K.txt` và file import/validate. Đã lược bỏ mức 1.000/10.000 để gọn; nếu cần phân tích xu hướng theo quy mô thì dùng dataset gốc ba mức đã lưu riêng trước đó.
- `00_LAB_SETUP/`: SQL/JS precheck, tạo hoặc reset dữ liệu LAB.
- `01_Storage/` → `02_Indexing/` → `03_Query_Processing/` → `04_Transaction/` → `05_Concurrency/` → `06_Recovery/`: **mỗi thư mục có đúng một hướng dẫn**. Recovery không thuộc năm chủ đề chính.
- `00_MAU_GHI_KET_QUA_29_TEST.csv`: mẫu 29 dòng để lưu kết quả và đường dẫn ảnh/log.

Mọi phép thử dùng database `dbms_sales_btl`. PostgreSQL có 6 bảng `public.*`, MongoDB có 6 collection cùng tên; LAB nằm ở schema `btl_lab` của PostgreSQL và collection tiền tố `btl_lab_` của MongoDB, **không tính vào số liệu 6 thực thể gốc**.

## B. Kiểm tra cài đặt (PowerShell Windows)

Mở **PowerShell** trong thư mục đã giải nén (File Explorer → địa chỉ thư mục → gõ `powershell`):

```powershell
psql --version
mongoimport --version
py -3 --version
```

- Nếu `psql` không nhận lệnh, dùng đường dẫn ví dụ `& "C:\Program Files\PostgreSQL\18\bin\psql.exe" --version`; thay 18 theo đường dẫn cài thực tế.
- Nếu `mongoimport` không có, cài **MongoDB Database Tools**, vì Compass không thay thế công cụ import hàng loạt JSONL mặc định.
- MongoDB phải ở trạng thái **PRIMARY** của replica set `rs0` để chạy transaction. Kiểm tra qua `00_LAB_SETUP/00_PRECHECK_MONGO.js` sau import.

## C. Nhập PostgreSQL mức 50.000 — chỉ khi chưa có/đã reset DB

**Cảnh báo: `postgresql/load_50000.sql` sẽ thực thi `schema.sql` với `DROP TABLE ... CASCADE`, thay thế dữ liệu trong sáu bảng gốc.** Chỉ dùng trên DB BTL, sau khi sao lưu thay đổi cần giữ. Nếu đã thấy đủ 236.020 bản ghi và index baseline sạch, **bỏ qua mục nhập**.

1. Đảm bảo database `dbms_sales_btl` đã tồn tại. Nếu cần tạo mới: pgAdmin kết nối database `postgres` → Query Tool → chạy riêng `CREATE DATABASE dbms_sales_btl;` (bật Auto Commit). **Không** chạy `DROP DATABASE` trừ khi thật sự chủ ý xóa tất cả và đã sao lưu.
2. Trong PowerShell mở ở **thư mục gốc ZIP mới giải nén**, chuyển đến nơi chứa bộ import:

```powershell
Set-Location .\00_DU_LIEU
psql -h localhost -p 5432 -U postgres -d dbms_sales_btl -v ON_ERROR_STOP=1 -f .\postgresql\load_50000.sql
```

3. Đợi `COPY 20`, `COPY 5000`, `COPY 1000`, `COPY 50000`, `COPY 150000`, `COPY 30000`; không được có `ERROR`. File này có `\i`/`\copy`, **không dán vào pgAdmin Query Tool**. Các đường dẫn `postgresql/` và `data/50000/` được tính tương đối từ `00_DU_LIEU`, vì vậy phải `Set-Location` đúng.
4. Nếu từng có LAB từ lần chạy trước, **khuyến nghị tạo database sạch trước khi import**. Việc chạy lại `schema.sql` trên database có LAB sẽ có thể xóa ràng buộc FK của LAB do `CASCADE`; `CREATE TABLE IF NOT EXISTS` không tự phục hồi ràng buộc đó.
5. Quay lại thư mục gốc khi xong: `Set-Location ..`.

## D. Nhập MongoDB mức 50.000 — chỉ khi cần

**Cảnh báo: `--drop` sẽ xóa và tạo lại đúng collection nêu trong từng lệnh.** Không dùng trên database có dữ liệu thật. Nếu MongoDB đã đủ 6 collection như ảnh kiểm tra trước đó, **không cần import lại**.

Mở PowerShell tại **thư mục gốc** và chạy:

```powershell
Set-Location .\00_DU_LIEU
$names = @('categories','customers','products','orders','order_items','stock_movements')
foreach ($n in $names) {
    mongoimport --uri "mongodb://localhost:27017/?replicaSet=rs0" --db dbms_sales_btl --collection $n --drop --stopOnError --type json --file "data/50000/mongodb/$n.jsonl"
    if ($LASTEXITCODE -ne 0) { throw "Import $n lỗi, dừng để kiểm tra" }
}
Set-Location ..
```

Nếu `mongoimport` chưa nằm trong PATH, dùng đường dẫn đầy đủ đến `mongoimport.exe`. **Không nạp JSONL bằng cách dán toàn bộ file vào shell Compass**; shell dành cho các script `.js` nhỏ trong gói.

## E. Precheck bắt buộc trước LAB

**PostgreSQL**: pgAdmin → chọn `dbms_sales_btl` → Query Tool → mở file `00_LAB_SETUP/00_PRECHECK_PG.sql` → F5.

**MongoDB**: Compass → vào `dbms_sales_btl` → **Open MongoDB shell** (`>_`) → mở `00_LAB_SETUP/00_PRECHECK_MONGO.js` bằng Notepad, copy toàn bộ nội dung, dán vào shell → Enter.

| Collection/bảng | Số bản ghi chuẩn |
|---|---:|
| categories | 20 |
| customers | 5.000 |
| products | 1.000 |
| orders | 50.000 |
| order_items | 150.000 |
| stock_movements | 30.000 |
| **Tổng** | **236.020** |

Dữ liệu chuẩn còn có `products ID=1: stock_qty=10, price_vnd=100000` và `ID=2: stock_qty=0`. Nếu kết quả khác, **dừng và kiểm tra dữ liệu/cleanup**. `orders` không được có các ID test `900000001..900000050` hoặc `910000001..910000004` trước khi bắt đầu.

**Kiểm tra nhất quán thêm**: PostgreSQL mở file `00_DU_LIEU/postgresql/validate.sql` và chạy F5; MongoDB copy file `00_DU_LIEU/mongodb/validate.js` vào shell. Cả hai cần `incorrect_order_totals=0` và `incorrect_line_totals=0`. Đây là dữ liệu sinh tổng hợp có `seed=2612026`, cùng ID nghiệp vụ nhưng **khác kiểu tổ chức dữ liệu**.

## F. Tạo LAB và xác nhận

Chạy theo thứ tự:

1. **pgAdmin:** `00_LAB_SETUP/01_PG_CREATE_LAB.sql` → F5. Phải thấy `A=100`, `B=100` ở bảng `btl_lab.items`.
2. **Compass shell:** `00_LAB_SETUP/02_MONGO_CREATE_LAB.js` → Enter. Phải thấy hai document `btl_lab_items`, `_id: 'A'`/`'B'`, mỗi `qty:100`.
3. **Kiểm tra phiên kết nối:** pgAdmin `00_LAB_SETUP/05_PG_CHECK_CONNECTIONS.sql` xem `pg_backend_pid()`; Mongo `00_LAB_SETUP/06_MONGO_CHECK_CONNECTIONS.js` xem PRIMARY và tên collection LAB.
4. Dữ liệu LAB gồm `btl_lab.items`, `customer_refs`, `documents`, `tx_events`, `recovery_demo` và collection Mongo tương ứng. Chúng phục vụ DS04/TR05–06/CC05–07/Recovery mà không sửa 6 thực thể gốc.

**Reset LAB giữa các test:** pgAdmin chạy `00_LAB_SETUP/03_PG_RESET_LAB.sql`; Mongo chạy `00_LAB_SETUP/04_MONGO_RESET_LAB.js`. Chỉ reset **sau khi tất cả transaction còn mở đã COMMIT/ROLLBACK**, nếu không có thể bị chờ khóa. LAB reset không xóa index thử nghiệm trên `orders` và không reset product 1: các phần Indexing/Transaction/Concurrency có cleanup riêng.

## G. Quy trình ghi số liệu để viết báo cáo

1. Trước mỗi test ghi: mã test, phiên bản DBMS, tier=50.000, các index hiện hữu, số lần thử, công cụ và thao tác.
2. Với SELECT/INDEX: lưu **result + execution plan**; PG `EXPLAIN (ANALYZE,BUFFERS)`, Mongo `.explain('executionStats')`; quan sát `actual time`, `Buffers`, `totalDocsExamined`, `totalKeysExamined`, `nReturned` nếu có.
3. Với TR/CC: lưu **trạng thái trước → thao tác → trạng thái sau**, lỗi được kỳ vọng như `23505`, `40P01`, `55P03`, Mongo `11000`/`WriteConflict`; một lỗi dự kiến **có thể là PASS**, phải có bằng chứng và dữ liệu cuối đúng.
4. Với test thay đổi dữ liệu: **chụp trước khi cleanup**, rồi cleanup và xác nhận dữ liệu baseline.
5. Ghi vào `00_MAU_GHI_KET_QUA_29_TEST.csv`; tạo thư mục ảnh/log của riêng nhóm nằm **ngoài ZIP phát hành** hoặc trong `ket_qua_cua_nhom/` sau khi giải nén. Không ghi đè ảnh kết quả cũ.
6. Để so sánh thời gian nghiêm túc, chạy lặp tối thiểu 5 lượt hoặc ghi rõ nếu chỉ có một lần; không so millisecond đơn lẻ khi cache, index, cấu hình và trạng thái máy khác nhau.

**Nguồn:** Assignment HK261, mục 1.2 và tiêu chí Demonstration; Chapter 1–6, Chapter 7 (tham khảo); tài liệu chính thức [PostgreSQL psql](https://www.postgresql.org/docs/18/app-psql.html), [MongoDB mongoimport](https://www.mongodb.com/docs/database-tools/mongoimport/), [MongoDB Transactions](https://www.mongodb.com/docs/manual/core/transactions/).
