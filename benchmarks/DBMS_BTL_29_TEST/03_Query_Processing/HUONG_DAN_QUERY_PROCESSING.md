# 03 — QUERY PROCESSING & OPTIMIZATION — QP01 đến QP08

**Phạm vi:** Chapter 4; thực hiện truy vấn tương đương giữa SQL PostgreSQL và MongoDB aggregation, quan sát thêm kế hoạch tối ưu ở QP05–QP06. Sau Indexing, đã **cleanup tất cả index demo** để kế hoạch đo ổn định. Các file QP01–QP07 **chỉ đọc dữ liệu**; QP08 tạo một customer thử nghiệm không có đơn, rồi dọn.

**Quy trình chung cho mỗi mã QP:** mở `QPxx_PG*.sql` trong pgAdmin Query Tool của `dbms_sales_btl` → F5 → lưu ảnh Data Output; mở `QPxx_MONGO*.js` trong Notepad → copy toàn bộ vào Compass **Open MongoDB shell (`>_`)** → Enter → lưu output. Không chỉ dựa vào thời gian: phải kiểm tra **dữ liệu nghiệp vụ và thứ tự sắp xếp** giống nhau.

| Test | PostgreSQL | MongoDB | Đầu ra cần đối chiếu |
|---|---|---|---|
| **QP01** | `QP01_PG.sql` | `QP01_MONGO.js` | Đơn của khách 1883 theo thời gian DESC, `order_id`, `status`, `total_vnd` |
| **QP02** | `QP02_PG.sql` | `QP02_MONGO.js` | `month`, `order_count`, `revenue_vnd`, chỉ `COMPLETED` |
| **QP03** | `QP03_PG.sql` | `QP03_MONGO.js` | Top 10 sản phẩm, tổng `units_sold`; SQL JOIN vs Mongo `$lookup` |
| **QP04** | `QP04_PG.sql` | `QP04_MONGO.js` | Top 10 khách mua nhiều, `total_spent_vnd`, `order_count` |
| **QP05** | `QP05_PG_JOIN_PLANS.sql` | `QP05_MONGO_LOOKUP_EXPLAIN.js` | JOIN execution plan; chi phí ước lượng/thực tế (PG), stages/docs/keys nếu có (Mongo) |
| **QP06** | `QP06_PG_SUBQUERY.sql` | `QP06_MONGO_SUBQUERY_EQUIVALENT.js` | 10 khách có ≥2 đơn COMPLETED; SQL IN(subquery) vs Mongo group/lookup |
| **QP07** | `QP07_PG_COMPOSITE_QUERY.sql` | `QP07_MONGO_COMPOSITE_QUERY.js` | 20 đơn theo `AND (OR)`, so cùng `order_id`/`_id` |
| **QP08** | SETUP → `QP08_PG_LEFT_JOIN.sql` → CLEANUP | SETUP → `QP08_MONGO_LEFT_JOIN.js` → CLEANUP | 25 khách ban đầu + 1 khách demo **không có đơn**, `orders_total=0` |

## QP01 — SELECT/Filter và ORDER BY

- PG: mở `QP01_PG.sql`; Mongo: `QP01_MONGO.js`. Ghi số dòng, 5 dòng đầu, ID cuối (nếu đủ), thứ tự giảm dần theo `ordered_at` và `order_id`.
- Mongo `_id` chính là `order_id` của PG; script đã đổi tên để dễ đối chiếu. Mốc thời gian chuyển UTC có định dạng `YYYY-MM-DDTHH:MM:SS`.

## QP02 — GROUP BY + SUM

- Chạy hai file; ghi toàn bộ tháng và tổng đơn, tổng doanh thu. Doanh thu chỉ lấy trạng thái `COMPLETED`, **không** cộng đơn PENDING/CANCELLED.
- Dữ liệu gốc có `completed_revenue_vnd=460789721000` và `COMPLETED=39852` trong `00_DU_LIEU/data/50000/manifest.json`; khi database vẫn ở baseline, tổng theo tháng phải khớp. Nếu đã có transaction sản sinh đơn demo, cleanup trước khi đo.

## QP03 — Multi-table JOIN / Mongo `$lookup`

- Chạy `QP03_PG.sql` và `QP03_MONGO.js`. Mongo trên mức 50k có thể chạy tương đối lâu, không ngắt nếu máy vẫn đang thực thi.
- Lưu `product_id`, `name`, `units_sold` cho 10 hàng, ghi thứ hạng. SQL JOIN ba bảng tương ứng Mongo `$lookup` từ `order_items` sang `orders`, rồi `products`.

## QP04 — Top khách chi tiêu

- Chạy hai file; ghi top 10 `customer_id`, `full_name`, `city`, `total_spent_vnd`, `order_count`. Không so riêng thứ tự khi giá trị bằng nhau nếu chưa kiểm tra khóa phụ.

## QP05 — Quan sát thuật toán JOIN được optimizer chọn

1. PG chạy file `QP05_PG_JOIN_PLANS.sql`: có **ba lệnh EXPLAIN** — kế hoạch mặc định, kế hoạch khi `enable_hashjoin=off`, rồi thêm `enable_mergejoin=off`. `SET LOCAL` nằm trong BEGIN/ROLLBACK nên không thay đổi cấu hình phiên về lâu dài. Ghi tên thuật toán thực tế: `Hash Join`, `Merge Join`, `Nested Loop` **nếu có**, `cost`, `actual time`, `Buffers` và số item 1..1000 được xử lý.
2. Mongo chạy `QP05_MONGO_LOOKUP_EXPLAIN.js`: giải thích pipeline `$lookup`, lưu phần kết quả `status`/`item_count`, và output explain (script giới hạn in ~16 KB).
3. **Lưu ý:** Không gọi `$lookup` là “Hash Join” nếu plan không nói vậy. PG optimizer được điều khiển để khảo sát lựa chọn, Mongo được quan sát theo cách thực tế của aggregation.
4. Dữ liệu 1.000 `order_items` đầu có tổng ba trạng thái lần lượt 87 CANCELLED, 810 COMPLETED, 103 PENDING theo file đối chiếu gốc; tổng = 1.000. Có thể kiểm tra bằng truy vấn cuối file PG.

## QP06 — Subquery (loại truy vấn đề BTL có nhắc)

- PG dùng **`IN (SELECT ... GROUP BY ... HAVING COUNT(*)>=2)`**; Mongo dùng `$group + $match + $lookup` để cho **kết quả nghiệp vụ tương đương**, không phải cú pháp subquery y hệt.
- Ghi 10 cặp `customer_id/full_name`, so cùng thứ tự tăng. PG file có thêm EXPLAIN để chứng minh kế hoạch thực hiện subquery.
- **Ràng buộc đề BTL:** việc script QP06 có subquery **không thay thế yêu cầu website/app hỗ trợ loại truy vấn này**. Phần ứng dụng cần kiểm tra riêng.

## QP07 — Composite AND + OR

- Chạy `QP07_PG_COMPOSITE_QUERY.sql` và `QP07_MONGO_COMPOSITE_QUERY.js`.
- PG `order_id` tương ứng Mongo `_id`. So 20 ID, status và `total_vnd`; điều kiện `status='COMPLETED' AND (total_vnd>=10000000 OR customer_id=1883)`.

## QP08 — LEFT JOIN chứng minh cả hàng không có match

**Bộ này có thêm customer thử nghiệm có ID `920000008`, không có đơn đặt hàng** để hình ảnh LEFT JOIN có hàng với `orders_total=0`, thay vì chỉ thấy các khách có đơn trên tập dữ liệu lớn.

1. PG chạy `QP08_PG_SETUP.sql`, Mongo chạy `QP08_MONGO_SETUP.js`; mỗi hệ được thêm một customer cùng ID, email `btl-qp08-no-order@example.test`.
2. PG chạy `QP08_PG_LEFT_JOIN.sql`, Mongo chạy `QP08_MONGO_LEFT_JOIN.js`.
3. Kỳ vọng **26 khách**, trong đó 25 khách ID 1..25 và một khách `920000008` có `orders_total=0`. Chụp **hàng không có match** trong hai kết quả.
4. PG `QP08_PG_CLEANUP.sql`, Mongo `QP08_MONGO_CLEANUP.js`; xác nhận `remaining_demo_customers=0`, Mongo `remaining=0`. **Không bỏ qua cleanup** vì ID này không thuộc 6 thực thể lịch sử ban đầu.

## Tập hợp bằng chứng tối thiểu

Đối với mỗi QP01–QP08: lưu mã test, câu truy vấn SQL, pipeline Mongo, kết quả logic (bảng hoặc CSV), tổng số dòng, ảnh output. Với QP05/QP06 lưu thêm execution plan; nếu đo thời gian, lấy nhiều lượt và ghi rõ “client wall-time” (Mongo QP01–04 in sẵn) khác `Execution Time` trong PG.

**Nguồn:** Chapter 4 (Query processing/optimization, JOIN, SELECT, aggregation, cost-based plans), [PostgreSQL EXPLAIN](https://www.postgresql.org/docs/18/sql-explain.html), [MongoDB Aggregation](https://www.mongodb.com/docs/manual/aggregation/), [MongoDB Explain](https://www.mongodb.com/docs/manual/reference/explain-results/).
