# Quy trình benchmark DBMS có thể tái lập — BẢN NHÁP (Issue #1)

> Phụ trách: Leader. Review với M2–M5 trước D8. **Tài liệu chưa có số đo thực nghiệm.** Đây là thiết kế phương pháp, không phải kết luận.

## 1. Mục đích và tính công bằng

So sánh PostgreSQL và MongoDB trên **cùng bài toán nghiệp vụ**, dữ liệu tổng hợp tương đương, lượng kết quả có thể đối chiếu và điều kiện chạy được ghi nhận. Hai hệ thống khác nhau về cách lưu trữ, bộ tối ưu hóa và công cụ đo; không kết luận DBMS nào tốt hơn toàn diện chỉ từ một metric.

**Hai nhóm số liệu không được trộn lẫn:**
1. **End-to-end query latency:** đo trên cùng benchmark client, dùng đồng hồ monotonic (ví dụ Node.js `process.hrtime.bigint()`); ghi rõ có tính thời gian nhận/giải mã kết quả không.
2. **DBMS diagnostics:** PostgreSQL `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)`; MongoDB `.explain("executionStats")`. Dùng để phân tích access method và số rows/keys/docs được duyệt. **Không coi thời gian diagnostics hai hệ thống là số đo latency trực tiếp tương đương.**

### Thông tin môi trường cần ghi

- Git commit SHA, phiên bản benchmark script, ngày giờ và múi giờ.
- Docker Desktop/Engine/Compose và phiên bản PostgreSQL/MongoDB **thực tế** (không chỉ image tag).
- OS/WSL2, kiến trúc CPU, số core, RAM khả dụng, giới hạn Docker CPU/RAM và các container khác đang chạy.
- Random seed, số bản ghi, phân phối và độ lệch dữ liệu, selectivity, tên database, collation, phiên bản schema/model.
- Định nghĩa index và những index thực sự tồn tại lúc đo; trạng thái PostgreSQL ANALYZE/statistics và MongoDB index build.
- Số kết nối, concurrency, batch size, isolation/read/write concern khi phù hợp, số lần warm-up và số lần lặp.

**Reference machine:** dùng một máy chuẩn để tạo số liệu so sánh cuối cùng. Mỗi thành viên có thể phát triển trên laptop riêng nhưng phải chạy lại kết quả dùng trong report trên máy chuẩn. Nếu máy đang chạy tác vụ gây nhiễu, dời lần đo và ghi nguyên nhân.

## 2. Dataset và kế hoạch đo (cần M2 duyệt)

- Dataset E-commerce sinh tổng hợp bằng **seed cố định**; cùng thông tin Customer/Product/Order và quan hệ nghiệp vụ trên cả hai DBMS, dù cách lưu quan hệ bằng khóa hay embed/reference có thể khác.
- **Quy mô đề xuất:** 10.000 sản phẩm (nhỏ), 100.000 sản phẩm (trung bình); 1.000.000 chỉ là tùy chọn **nếu máy chuẩn chịu được**. Ghi rõ kích thước record, phân phối category/stock/price.
- Có seed/reset được mô tả rõ; đối chiếu row/document counts và checksum hoặc normalized results khi phù hợp.
- Dùng cùng query parameters ở từng quy mô; lưu số bản ghi được chọn/trả về; thử cả điều kiện selectivity cao và thấp.
- Cập nhật planner statistics phù hợp và nhất quán; không ép DBMS chọn index trong so sánh chính.
- Khi đo baseline **không có secondary index đang khảo sát**, tránh dùng predicate primary-key/`_id`. Phải kiểm kê index được tạo ngầm bởi PK/unique constraints.

## 3. Quy trình đo đề xuất (có thể điều chỉnh khi chốt D5)

1. Xác định scenario, Git commit, quy mô/seed, index configuration và query; reset/seed khi cần, lưu cấu hình.
2. Kiểm tra **correctness**: cùng business query phải cho cùng bộ ID/số lượng kết quả trên hai DBMS.
3. Chạy **5 lần warm-up**, rồi đo **20 lần lặp** cho mỗi DB/query/index configuration. Đây là đề xuất nhóm, **không phải con số bắt buộc từ đề môn học**.
4. Giữ concurrency như nhau; thay đổi thứ tự chạy các DBMS/cấu hình để hạn chế sai lệch do thứ tự. Không đồng thời chạy hai timed workload trừ khi đó chính là scenario cần nghiên cứu.
5. Lưu từng latency sample vào raw CSV; tính median, p95, độ phân tán; lỗi và timeout phải lưu như outcome chứ không âm thầm loại bỏ.
6. Lưu explain plans bằng lượt chạy riêng để phân tích, kèm query, tham số và index DDL.
7. Nếu có điều kiện, lặp lại từng scenario trong ít nhất hai phiên đo khác nhau; ghi hạn chế do cache/warm-start.
8. Nêu hạn chế: optimizer khác nhau, data model/storage format, nhiễu tài nguyên, driver và môi trường.

**Không được:** chọn riêng lần chạy nhanh nhất; so PostgreSQL planning time với MongoDB client latency; coi MongoDB `executionTimeMillis` tương đương bất kỳ số đo PostgreSQL không cùng phương pháp; khẳng định index luôn tăng hiệu năng.

## 4. Định dạng raw CSV thống nhất

`run_id,git_sha,dbms,db_version,scenario,dataset_size,seed,index_config,query_params,iteration,warmup,latency_ms,returned_count,status,error_code,started_at`

Các file bổ sung mỗi lần chạy: `environment.json`, `index_definitions.sql|js`, `plans/postgres/*.json`, `plans/mongodb/*.json`, `results.csv`, `analysis.md`.

## 5. Quy ước thư mục chung

```text
experiments/<topic>/
  README.md
  scripts/
  plans/
  results/          # chỉ commit CSV mẫu đã loại dữ liệu nhạy cảm; file lớn chia sẻ qua artifact
  analysis.md
```

README của mỗi experiment ghi: lệnh chạy chính xác, điều kiện chuẩn bị, expected results, cách cleanup/reset và Issue liên quan.

## 6. Metric theo từng topic

| Topic | Kiểm tra correctness | Quan sát đề xuất |
|---|---|---|
| Storage | Cùng thông tin nghiệp vụ và số lượng; giải thích trade-off embed/reference | DB footprint, row/document sizes, import time (đo riêng) |
| Indexing | Cùng predicates/result IDs giữa baseline, single-field, composite | median/p95, access plan, scanned keys/docs/rows, index size |
| Query Processing | Cùng ngữ nghĩa/output, kể cả null, thứ tự và trùng lặp | latency, kết quả, plan stages, examined/returned |
| Transaction | Invariant all-or-nothing cho order + inventory khi thành công/thất bại | commit/rollback correctness, errors, duration |
| Concurrency | Không xuất hiện trạng thái tồn kho/đơn hàng sai khi tranh chấp | throughput, latency, retries, conflicts/error rate |

## 7. Nguồn chính thức

- PostgreSQL EXPLAIN: https://www.postgresql.org/docs/current/using-explain.html
- PostgreSQL indexes: https://www.postgresql.org/docs/current/indexes.html
- MongoDB explain results: https://www.mongodb.com/docs/manual/reference/explain-results/
- MongoDB query plan: https://www.mongodb.com/docs/manual/core/query-plans/
- MongoDB transactions: https://www.mongodb.com/docs/manual/core/transactions/
