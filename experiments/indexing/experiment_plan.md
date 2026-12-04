# Kế hoạch thực nghiệm Indexing — PostgreSQL vs MongoDB

Phụ trách: Leader | Issue: #1 | Hạn thiết kế Phase 1: D8 | Trạng thái: **BẢN NHÁP**
Phụ thuộc: schema và bộ sinh dữ liệu seed cố định của M2; M3 xác nhận ngữ nghĩa predicates tương đương.

## Câu hỏi nghiên cứu

Với workload Product/Inventory trong E-commerce, index thay đổi access path, end-to-end latency và chi phí lưu trữ index ra sao trên PostgreSQL và MongoDB?

**Chưa có kết quả hay DBMS thắng cuộc.** Tất cả kết luận phải dựa vào dữ liệu và môi trường thực nghiệm của nhóm.

## Thuộc tính dữ liệu chung được đề xuất

Các field logic dự kiến: `product_id`, `category_id`, `price`, `stock`, `created_at`.
Đây là thuộc tính **theo nghiệp vụ, chưa phải schema/table/collection cuối cùng**. M2 quyết định tên field, kiểu dữ liệu, index do constraints tạo và lựa chọn embed/reference.

Dữ liệu, predicate, result set và thứ tự kết quả phải tương đương ở cả hai DBMS; kiểm soát collation, null handling và pagination khi cần.

## E1 — Baseline so với single-field secondary index

- **Câu hỏi:** Tìm sản phẩm theo `category_id` đã chọn.
- **Baseline:** không tạo secondary index riêng cho predicate cần thử; kiểm kê các index ngầm do PK/unique constraint.
- **Có index:** PostgreSQL dùng B-tree trên `category_id`; MongoDB dùng ascending index trên `category_id`.
- Kiểm tra cùng danh sách product ID và cùng số lượng kết quả.
- So sánh median/p95 latency, access/scan method, rows/keys/docs examined và dung lượng index nếu đo được.
- Thử category có tần suất thấp và cao; không chỉ chọn một category chứa gần như mọi sản phẩm.

**SQL/MongoDB minh họa (phải đổi tên theo schema M2; chưa chạy trực tiếp khi schema chưa được duyệt):**

```sql
-- PostgreSQL illustration
CREATE INDEX idx_product_category ON product(category_id);
EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)
SELECT product_id, category_id, price
FROM product WHERE category_id = 4 ORDER BY product_id;
```

```javascript
// MongoDB shell illustration
db.products.createIndex({ category_id: 1 }, { name: "idx_product_category" });
db.products.find(
  { category_id: 4 },
  { _id: 0, product_id: 1, category_id: 1, price: 1 }
).sort({ product_id: 1 }).explain("executionStats");
```

## E2 — Composite index cho điều kiện kết hợp và khoảng giá

- **Câu hỏi:** Tìm sản phẩm thuộc category X có `price BETWEEN a AND b`, sắp xếp theo giá và product key.
- **Baseline:** không có matching composite index; ghi lại single-field index còn tồn tại từ E1 (nếu có).
- **Có index:** PostgreSQL B-tree `(category_id, price)`; MongoDB compound `{category_id: 1, price: 1}`.
- Theo dõi index key order, filter/sort coverage, access plan và số lượng kết quả.
- Quy tắc thiết kế compound index/ESR ở MongoDB và multicolumn index ở PostgreSQL **không giống hoàn toàn**; cần phân tích plan đo được.

```sql
CREATE INDEX idx_product_category_price ON product(category_id, price);
EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)
SELECT product_id, category_id, price FROM product
WHERE category_id = 4 AND price BETWEEN 100000 AND 500000
ORDER BY price, product_id;
```

```javascript
db.products.createIndex(
  { category_id: 1, price: 1 },
  { name: "idx_product_category_price" }
);
db.products.find(
  { category_id: 4, price: { $gte: 100000, $lte: 500000 } },
  { _id: 0, product_id: 1, category_id: 1, price: 1 }
).sort({ price: 1, product_id: 1 }).explain("executionStats");
```

**Lưu ý:** `product_id` được đưa vào sort để output có thứ tự ổn định, nhưng index hai field minh họa **không bảo đảm xử lý được toàn bộ thao tác sort**. Ghi lại sort stage phát sinh, nếu có. Xác nhận đơn vị price và projection MongoDB sau khi chốt schema.

## E3 — Ảnh hưởng thứ tự key và selectivity

- So sánh `(category_id, price)` với `(price, category_id)` trên workload E2 ở từng DBMS.
- Chạy query chỉ lọc category, chỉ lọc price range, lọc kết hợp và thay đổi selectivity.
- Khi so sánh các cấu hình, xóa **chỉ index thử nghiệm thay thế** giữa các lần chạy; không để hai composite indexes cùng tồn tại ngoài ý muốn (trừ scenario riêng).
- Ghi nhận lựa chọn optimizer và hệ quả quan sát được; **không giả định index nào chắc chắn nhanh hơn**.

## Quy tắc bắt buộc cho cả ba thí nghiệm

1. Xác minh dataset, query và normalized output tương đương.
2. Liệt kê default/constraint indexes trước mỗi lần chạy.
3. Dùng M2 seed/reset; không thay đổi dữ liệu giữa các cấu hình so sánh.
4. Chạy trên một reference machine; ghi Docker limits và các container đang hoạt động.
5. Tuân thủ `docs/benchmark_protocol.md` về warm-up, số lần lặp, raw CSV và plans.
6. Không so thời gian `EXPLAIN` của DBMS này với client latency của DBMS kia.
7. Chỉ xóa index được tạo cho experiment; **không xóa PK/unique indexes bắt buộc**.
8. Lưu lỗi, nhiễu, timeout và những trường hợp index không cải thiện tốc độ.

## Điều kiện bàn giao D8

- [ ] M2/M3 đã xác nhận fields và ngữ nghĩa predicate.
- [ ] Chốt workload E1/E2/E3.
- [ ] Viết index DDL và MongoDB `createIndex` theo model cuối.
- [ ] Chốt dataset và query parameters có thể tái lập.
- [ ] Thống nhất CSV schema, lệnh capture plan và reset protocol.
- [ ] Có thể demo một phép `explain` thử nếu môi trường đã sẵn sàng; benchmark chính thức và phân tích số liệu nằm ở Phase 2.

## Nguồn chính thức

- https://www.postgresql.org/docs/current/indexes.html
- https://www.postgresql.org/docs/current/indexes-multicolumn.html
- https://www.postgresql.org/docs/current/using-explain.html
- https://www.mongodb.com/docs/manual/indexes/
- https://www.mongodb.com/docs/manual/core/indexes/index-types/index-compound/
- https://www.mongodb.com/docs/manual/reference/explain-results/
