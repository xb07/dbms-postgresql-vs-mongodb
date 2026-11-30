# 05 — CONCURRENCY CONTROL — CC01 đến CC07

**Phạm vi:** Chapter 5–6. **Đây là phần cần chạy nhiều kết nối thực sự.** PostgreSQL: nhiều **Query Tool có PID khác nhau** trong pgAdmin; MongoDB: script `.js` tạo hai session độc lập trong shell Compass; CC01–CC03: Python tạo 5/20/50 luồng, hai GUI dùng để xem kết quả. **Không cần nhiều máy.** Không thể chứng minh concurrent transactions chỉ bằng mở hai tab mà cả hai dùng chung connection/PID.

**Bắt đầu:** đã cleanup Transaction, `products ID=1: stock_qty=10`, `ID=2: stock_qty=0`, `btl_lab.items A/B=100`, Mongo là replica set `rs0` PRIMARY. Trước mỗi case TR/CC, không để một `BEGIN` từ bài khác còn mở.

| Mã | Bài thử | PostgreSQL | MongoDB |
|---|---|---|---|
| CC01 | 5 khách mua 10 hàng | `05_concurrency.py --threads 5` | cùng script `--db mongo` |
| CC02 | 20 khách mua 10 hàng | `05_concurrency.py --threads 20` | cùng script |
| CC03 | 50 khách mua 10 hàng | `05_concurrency.py --threads 50` | cùng script |
| CC04 | Write–write conflict | `CC04_00` → `01` → `02` → `03` → `04` → `05` | `CC04_01_MONGO_CC04_WRITE_CONFLICT.js` |
| CC05 | Deadlock thực tế PG; write conflict Mongo | `CC05_PG_*.sql` bằng 3 Query Tool | `CC05_MONGO_2_DOC_WRITE_CONFLICT.js` |
| CC06 | Non-repeatable read / snapshot | `CC06_PG_*.sql` bằng 2 Query Tool | `CC06_MONGO_SNAPSHOT.js` |
| CC07 | Lost update do ghi giá trị client cũ; atomic fix | `CC07_PG_*.sql` bằng 2 Query Tool | `CC07_MONGO_LOST_UPDATE_AND_FIX.js` |

## CC01–CC03 — Chạy Python trực tiếp, không dùng BAT

### Chuẩn bị một lần

Mở PowerShell **tại thư mục gốc giải nén** (có `requirements.txt`):

```powershell
py -3 -m pip install -r .\requirements.txt
```

Nhập mật khẩu PostgreSQL vào biến môi trường tạm **chỉ cho cửa sổ PowerShell này** (không lưu ra file, không đặt mật khẩu vào đối số dòng lệnh):

```powershell
$secure = Read-Host 'Nhap mat khau PostgreSQL' -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try { $env:PGPASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
```

### Chạy lấy số liệu CSV/JSON (khuyến nghị 5 lượt/case)

Với PostgreSQL, chạy **lần lượt** (đổi số luồng ở `--threads`):

```powershell
py -3 .\05_Concurrency\05_concurrency.py --db postgres --tier 50000 --threads 5 --repeats 5 --pg-dsn "host=localhost port=5432 dbname=dbms_sales_btl user=postgres" --output-dir .\ket_qua\cc
py -3 .\05_Concurrency\05_concurrency.py --db postgres --tier 50000 --threads 20 --repeats 5 --pg-dsn "host=localhost port=5432 dbname=dbms_sales_btl user=postgres" --output-dir .\ket_qua\cc
py -3 .\05_Concurrency\05_concurrency.py --db postgres --tier 50000 --threads 50 --repeats 5 --pg-dsn "host=localhost port=5432 dbname=dbms_sales_btl user=postgres" --output-dir .\ket_qua\cc
```

Với MongoDB, chạy **lần lượt**:

```powershell
py -3 .\05_Concurrency\05_concurrency.py --db mongo --tier 50000 --threads 5 --repeats 5 --mongo-uri "mongodb://localhost:27017/?replicaSet=rs0" --output-dir .\ket_qua\cc
py -3 .\05_Concurrency\05_concurrency.py --db mongo --tier 50000 --threads 20 --repeats 5 --mongo-uri "mongodb://localhost:27017/?replicaSet=rs0" --output-dir .\ket_qua\cc
py -3 .\05_Concurrency\05_concurrency.py --db mongo --tier 50000 --threads 50 --repeats 5 --mongo-uri "mongodb://localhost:27017/?replicaSet=rs0" --output-dir .\ket_qua\cc
```

Script **tự reset các order/item thuộc vùng ID demo + stock1=10 trước mỗi lượt**, và theo mặc định dọn sau kết thúc. File CSV/JSON trong `ket_qua/cc/` chứa mỗi lượt: `success`, `out_of_stock`, `retry_count`, `conflict_errors`, `db_errors`, `elapsed_ms`, `final_stock`, `created_orders`, `pass` và median/min/max trong JSON. **Không ghi PASS nếu còn lỗi chưa phục hồi hoặc dữ liệu sai.**

**Kỳ vọng không bán vượt kho:** CC01 (5 luồng) → `success=5`, `out_of_stock=0`, `stock=5`; CC02 (20) → `success=10`, `out_of_stock=10`, `stock=0`; CC03 (50) → `success=10`, `out_of_stock=40`, `stock=0`. Các con số này là **kỳ vọng**, không phải kết quả tự động đảm bảo; nếu lỗi thì lưu chi tiết để phân tích.

### Giữ dữ liệu để chụp ảnh trên GUI

Ví dụ với CC02 PG (thay `20` bằng 5/50 nếu cần):

```powershell
py -3 .\05_Concurrency\05_concurrency.py --db postgres --tier 50000 --threads 20 --repeats 1 --keep-test-data --pg-dsn "host=localhost port=5432 dbname=dbms_sales_btl user=postgres" --output-dir .\ket_qua\cc
```

Ngay sau đó pgAdmin chạy `01_PG_CHECK.sql` để chụp `stock_qty`, order/item mới, tổng tiền. **Xong mới reset**:

```powershell
py -3 .\05_Concurrency\05_concurrency.py --db postgres --tier 50000 --threads 20 --repeats 1 --reset-only --pg-dsn "host=localhost port=5432 dbname=dbms_sales_btl user=postgres" --output-dir .\ket_qua\cc
```

Mongo tương tự với `--db mongo --mongo-uri ... --keep-test-data`, kiểm tra bằng `01_MONGO_CHECK.js` và đặt `--reset-only` sau khi chụp. **Không chạy tiếp CC khác khi còn dữ liệu `--keep-test-data`.** Sau bài PG cuối, gỡ mật khẩu khỏi phiên PowerShell: `Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue`.

## CC04 — Write–write conflict, 2 connections (X là product ID 1)

**PostgreSQL:** mở **Query Tool A (T1), Query Tool B (T2), Query Tool C (quan sát)**; xác nhận `pg_backend_pid()` khác nhau bằng `00_LAB_SETUP/05_PG_CHECK_CONNECTIONS.sql`.

1. Chạy `CC04_00_PG_PRECHECK.sql`: stock=10.
2. Tab A chạy `CC04_01_PG_T1_BEGIN.sql`: T1 giữ UPDATE chưa commit, trong T1 stock=9.
3. Tab B chạy `CC04_02_PG_T2_CONFLICT.sql`: T2 UPDATE cùng row; script đặt `lock_timeout='20s'`, T2 sẽ chờ khóa đến khi timeout nếu T1 chưa rollback.
4. **Trong lúc B đang chạy**, tab C chạy SQL từ `00_LAB_SETUP/05_PG_CHECK_CONNECTIONS.sql` để thấy `wait_event_type='Lock'`, `pg_blocking_pids` trỏ đến PID T1. Lưu ảnh B đang đợi, C đang giám sát.
5. Khi B báo SQLSTATE **55P03** (lock timeout), chạy `CC04_03_PG_T2_ROLLBACK.sql` **trong B**; sau đó `CC04_04_PG_T1_ROLLBACK.sql` **trong A**; cuối cùng `CC04_05_PG_FINAL_VERIFY.sql` xác nhận stock=10.

**MongoDB:** chạy `CC04_01_MONGO_CC04_WRITE_CONFLICT.js` trong Compass shell. Script mở **hai session transaction** cùng ghi `_id=1`, mong đợi `WriteConflict`/LockTimeout, abort cả hai, stock cuối=10; xác nhận lại với `CC04_02_MONGO_VERIFY.js`.

**Không nhầm:** conflict là cặp thao tác cùng dữ liệu; một giao dịch **chờ khóa** (PG) hoặc **abort do WriteConflict** (Mongo) chưa phải deadlock.

## CC05 — Deadlock: chu trình chờ giữa A và B

**PostgreSQL, bắt buộc dùng 3 Query Tool khác PID**. Reset LAB A=B=100:

1. Tab A → `CC05_PG_T1_LOCK_A.sql` (T1 khóa A, giữ mở).
2. Tab B → `CC05_PG_T2_LOCK_B.sql` (T2 khóa B, giữ mở).
3. Tab A → `CC05_PG_T1_WAIT_B.sql` (đang chờ B; không đóng Tab A).
4. Tab C → `CC05_PG_WATCHER.sql` chụp PID đang bị block.
5. Tab B → `CC05_PG_T2_WAIT_A.sql`, tạo **T1 đợi T2 và T2 đợi T1**. PG phát hiện deadlock, một transaction có thể bị lỗi **SQLSTATE 40P01**, **không đoán transaction nào bị chọn làm nạn nhân**.
6. Sau khi hai tab có thể nhận lệnh: chạy `CC05_PG_BOTH_ROLLBACK.sql` **trên cả A và B**, kiểm tra A=B=100. Nếu cần reset, chỉ reset LAB khi cả hai transaction đã kết thúc.

**Mongo:** chạy `CC05_MONGO_2_DOC_WRITE_CONFLICT.js` (T1 và T2 cập nhật A/B theo thứ tự khác nhau). Mong đợi `WriteConflict` và abort; **không gọi đây là mô phỏng cùng thuật toán deadlock detection của PostgreSQL**. Lưu mã lỗi và A/B=100 sau abort.

**Giải thích từ slide:** wait-for graph của PG có `T1→T2` và `T2→T1`, tạo chu trình nên deadlock. **Wait-for graph khác precedence graph dùng phân tích serializability.**

## CC06 — Snapshot / Non-repeatable Read

**PostgreSQL, hai Query Tool A/B khác PID; luôn reset LAB A=100 trước từng pha:**

- **READ COMMITTED:** A `CC06_PG_RC_T1_START.sql` thấy 100; B `CC06_PG_T2_UPDATE_COMMIT.sql` cập nhật lên 101 và commit; A `CC06_PG_T1_SECOND_READ.sql` thấy **101**, rồi ROLLBACK. Reset LAB A=100.
- **REPEATABLE READ:** A `CC06_PG_RR_T1_START.sql` thấy 100; B cập nhật/commit lên 101; A đọc lần hai thấy **100** (snapshot cũ), rồi ROLLBACK. Reset LAB.

**Mongo:** `CC06_MONGO_SNAPSHOT.js` tạo snapshot transaction; đọc trong session trước/sau ghi ở ngoài vẫn thấy 100, đọc ngoài thấy 101; script tự đặt A về 100. **Không nói Mongo `snapshot` giống hoàn toàn isolation level của PG**, chỉ so hành vi được quan sát.

## CC07 — Lost update ứng dụng và atomic update

**PostgreSQL, hai Query Tool A/B; reset LAB A=100:**

1. A `CC07_PG_STALE_T1_READ.sql`: đọc giá trị 100, ứng dụng dự định ghi **99** nhưng chưa viết.
2. B `CC07_PG_T2_WRITE.sql`: cộng 10 → 110 (autocommit).
3. A `CC07_PG_T1_STALE_WRITE.sql`: ghi giá trị cũ **99**, làm mất thay đổi +10; chụp `observed_lost_update_99`.
4. Reset LAB A=100 từ session độc lập; chạy `CC07_PG_ATOMIC_FIX.sql`: hai phép `qty=qty+10`, `qty=qty-1` → **109**, rồi script reset về 100.

**Mongo:** `CC07_MONGO_LOST_UPDATE_AND_FIX.js`: dùng hai client session, `$set` giá trị client cũ cho 99 rồi `$inc` nguyên tử cho 109, tự reset 100. **Đây là minh họa lỗi read–modify–write ở ứng dụng, không phải DBMS tự đánh mất update khi dùng atomic update đúng.**

## Bằng chứng báo cáo và điều kiện kết thúc

- CC01–03: CSV/JSON 5 lượt, median/min/max, số giao dịch thành công/hết hàng, số retry và stock cuối; ảnh Data Output/Compass khi giữ dữ liệu.
- CC04–05: **ảnh 2–3 PID độc lập**, trạng thái chờ/lỗi, wait-for graph hoặc blocking PID, snapshot dữ liệu cuối.
- CC06: 100→101 (PG RC), 100→100 (PG RR), Mongo snapshot 100→100 và outside 101.
- CC07: 100→110→99 so với 100→110→109; chú thích lỗi client stale value.
- Dọn sạch: `products ID=1 stock=10`, A=B=100, không còn order/item ID `900000001..900000050`.

**Nguồn:** Chapter 5–6 (conflict, serializability, 2PL, deadlock, MVCC), [PostgreSQL explicit locking](https://www.postgresql.org/docs/18/explicit-locking.html), [PostgreSQL isolation](https://www.postgresql.org/docs/18/transaction-iso.html), [MongoDB transaction conflicts](https://www.mongodb.com/docs/manual/core/transactions-production-consideration/).
