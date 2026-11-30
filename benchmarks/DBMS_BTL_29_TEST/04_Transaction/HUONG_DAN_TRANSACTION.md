# 04 — TRANSACTION — TR01 đến TR06

**Phạm vi:** Chapter 5; quan sát COMMIT, ROLLBACK, lỗi ứng dụng, lỗi khóa duy nhất, khả năng nhìn thấy thay đổi từ phiên khác. **Chỉ bắt đầu sau khi IDX đã cleanup, QP08 đã cleanup và `products ID=1 stock=10`, `ID=2 stock=0`, LAB `A/B=100`.** MongoDB bắt buộc chạy trên replica set `rs0` ở PRIMARY.

**Ghi nhớ:** Các ID `910000001..910000004` chỉ dùng cho TR01–TR04. LAB `btl_lab.*` và `btl_lab_*` chỉ dùng cho TR05–TR06. **Không chạy TR01–TR04 lẫn với CC01–CC04.** Mỗi lỗi mong đợi vẫn phải ghi nhận và kiểm tra trạng thái cuối.

| Test | Mục tiêu | PostgreSQL | MongoDB |
|---|---|---|---|
| **TR01** | COMMIT 3 thao tác liên quan | `TR01_PG_COMMIT.sql` | `TR01_MONGO_COMMIT.js` |
| **TR02** | ROLLBACK toàn giao dịch | `TR02_PG_ROLLBACK.sql` | `TR02_MONGO_ROLLBACK.js` |
| **TR03** | Hết hàng, không lập đơn | `TR03_PG_OUT_OF_STOCK.sql` | `TR03_MONGO_OUT_OF_STOCK.js` |
| **TR04** | Duplicate key làm transaction lỗi | `TR04_PG_STEP1_ERROR.sql` → `TR04_PG_STEP2_ROLLBACK.sql` | `TR04_MONGO_ERROR_ROLLBACK.js` |
| **TR05** | COMMIT rồi đọc từ session mới | `TR05_PG_COMMIT_DURABILITY_STEP1.sql` → `TR05_PG_VERIFY_OTHER_CONNECTION.sql` | `TR05_MONGO_COMMIT_VERIFY.js` |
| **TR06** | Không đọc được thay đổi chưa COMMIT | `TR06_PG_UNCOMMITTED_T1.sql` → T2 → rollback T1 | `TR06_MONGO_UNCOMMITTED_VISIBILITY.js` |

## Precheck và cleanup TR01–TR04

1. PG: `00_PG_SNAPSHOT.sql`; Mongo: `00_MONGO_SNAPSHOT.js`. Cả hai phải thấy sản phẩm 1 = **10**, sản phẩm 2 = **0**, chưa có order/item demo TR01..04.
2. Nếu sản phẩm 1 còn **9** vì TR01 trước đó đã COMMIT, hãy chạy **riêng** `99_PG_CLEANUP.sql` và `99_MONGO_CLEANUP.js` sau khi đã chụp số liệu, không chạy cleanup nếu ID bị chiếm bởi dữ liệu lạ. Cleanup chỉ xóa ID `910000001..910000004` và đặt sản phẩm 1 về 10, sản phẩm 2 về 0.
3. Sau **mỗi DBMS**, dọn và kiểm tra stock=10 trước khi chuyển TR02/TR04. Dọn PostgreSQL không tự dọn MongoDB.

## TR01 — COMMIT và tính nguyên tử trên nhiều thực thể

- PG chạy `TR01_PG_COMMIT.sql`; Mongo chạy `TR01_MONGO_COMMIT.js` (copy nguyên JS vào shell Compass).
- **Kỳ vọng:** stock sản phẩm 1: `10→9`; có đúng một order `_id`/`order_id=910000001`, một order_item cùng ID; tổng tiền 100.000 VND. Chụp ba đối tượng và thông báo COMMIT thành công.
- **Sau khi chụp:** chạy `99_PG_CLEANUP.sql` và `99_MONGO_CLEANUP.js`, kiểm tra sản phẩm 1 trở lại 10 và order demo không còn.

## TR02 — ROLLBACK chủ động

- PG `TR02_PG_ROLLBACK.sql`; Mongo `TR02_MONGO_ROLLBACK.js`.
- Quan sát bên trong giao dịch: stock tạm thời 9, order/item vừa tạo; **sau ROLLBACK/abort:** stock=10, `orders=0`, `order_items=0` cho ID=910000002.
- Ghi màn hình trước/sau, nhấn mạnh “mọi thao tác đều bị hủy”.

## TR03 — Hết hàng

- PG `TR03_PG_OUT_OF_STOCK.sql`; Mongo `TR03_MONGO_OUT_OF_STOCK.js`.
- Sản phẩm 2 có stock=0. UPDATE có điều kiện `stock>=1` **không sửa hàng/document nào**. Không có order demo ID=910000003; stock vẫn 0. Đây là kiểm thử logic nghiệp vụ được thực thi trong giao dịch, không phải lỗi hệ quản trị.

## TR04 — Lỗi trùng khóa và rollback

1. Kiểm tra stock1=10 và ID=910000004 chưa có.
2. PG mở **một Query Tool**, chạy `TR04_PG_STEP1_ERROR.sql`. Lỗi **SQLSTATE 23505 duplicate key** là kết quả **mong đợi**. Giữ cùng connection; chạy ngay `TR04_PG_STEP2_ROLLBACK.sql` để xác nhận stock=10 và order/item ID 910000004 = 0.
3. Nếu pgAdmin có tùy chọn “Auto rollback on error”, kết nối có thể đã tự rollback sau lỗi; vẫn phải chạy câu kiểm tra sau để xác nhận DB. **Không COMMIT giao dịch lỗi.** Nếu Query Tool đã đổi PID, chụp lỗi và nêu rõ session bị reset.
4. Mongo chạy `TR04_MONGO_ERROR_ROLLBACK.js`; mong đợi duplicate key **11000**, script abort transaction, sau đó stock=10 và không còn order/item.
5. Lưu cả **thông báo lỗi và ảnh trạng thái dữ liệu cuối**. Không coi lỗi mong đợi là test thất bại.

## TR05 — Session mới nhìn thấy dữ liệu đã COMMIT

- Chạy LAB setup/reset A/B=100 nếu cần.
- PG mở **hai Query Tool độc lập** (kiểm tra `SELECT pg_backend_pid()` cho hai PID khác). Tab A chạy `TR05_PG_COMMIT_DURABILITY_STEP1.sql`, tab B chạy `TR05_PG_VERIFY_OTHER_CONNECTION.sql` thấy `BTL_TR05` sau COMMIT. Dọn `TR05_PG_CLEANUP.sql`.
- Mongo chạy `TR05_MONGO_COMMIT_VERIFY.js`: session đầu ghi/commit một document trong `btl_lab_tx_events`, **session mới** đọc được. Dọn `TR05_MONGO_CLEANUP.js`.
- **Không gọi đây là thử nghiệm chịu mất điện/crash**: nó chứng minh thay đổi được commit nhìn thấy từ kết nối khác. Kiểm chứng durability qua sự cố máy chủ cần bài recovery khác.

## TR06 — Đọc dữ liệu chưa COMMIT (Dirty Read prevention)

- Reset LAB A=100 trước test.
- PG Tab A chạy `TR06_PG_UNCOMMITTED_T1.sql`: BEGIN + UPDATE A=107 **không COMMIT**. Tab B (PID khác) chạy `TR06_PG_UNCOMMITTED_T2.sql`, kỳ vọng vẫn thấy **100**. Quay lại Tab A chạy `TR06_PG_UNCOMMITTED_END_T1.sql` → ROLLBACK, sau cùng A=100.
- Mongo chạy `TR06_MONGO_UNCOMMITTED_VISIBILITY.js`: session ghi chưa commit thấy 107, bên ngoài thấy 100, sau abort vẫn 100.
- Chụp **cả kết quả đọc bên trong và ngoài giao dịch**, không chỉ kết quả cuối. Nếu Tab B bị treo do khóa hoặc đọc thấy 107, dừng và kiểm tra có phải hai session độc lập hay không.

## Các trường số liệu cần lưu

- TR01: `stock_before`, `stock_after_commit`, số order/item tạo, total_vnd.
- TR02–TR04: trạng thái tạm, kết quả rollback, lỗi/SQLSTATE/code nếu có, số bản ghi còn lại.
- TR05: PID/session mới và document/row thấy sau COMMIT.
- TR06: đọc T1 trước/giữa, đọc T2 trong lúc T1 chưa commit, đọc sau rollback.
- Mỗi test kết thúc bằng **snapshot sạch**. Trước phần Concurrency, **không giữ transaction đang mở**.

**Nguồn:** Chapter 5 (ACID, states, recoverability, isolation), [PostgreSQL transactions](https://www.postgresql.org/docs/18/tutorial-transactions.html), [MongoDB transactions](https://www.mongodb.com/docs/manual/core/transactions/).
