# Yêu cầu ứng dụng — BẢN NHÁP chờ chốt thiết kế (Issue #1)

> **Trạng thái: ĐỀ XUẤT, CHƯA PHÊ DUYỆT.** Domain đề xuất từ trao đổi trong nhóm: **E-commerce Order & Inventory Management** (quản lý đơn hàng và tồn kho thương mại điện tử). Leader duyệt phạm vi nghiệp vụ; Member 2 chịu trách nhiệm thiết kế dữ liệu vật lý. Tài liệu này **chưa chốt** schema hoặc kiến trúc DBMS.
>
> **Căn cứ đề bài:** `1.2 (domain, 5 topic DBMS, yêu cầu chức năng) và `3 (rubric) của `Assignment_HK261_A01.pdf`. Assignment yêu cầu tối thiểu **2 × số thành viên** chức năng nghiệp vụ, không tính login/logout: nhóm 5 người cần **ít nhất 10 chức năng**, đồng thời có đủ 8 loại truy vấn/cập nhật từ a đến h.

## 1. Mục tiêu và điều kiện nghiệm thu

Xây dựng web application có thể demo (React/Vite + Express) để quản lý đơn hàng và tồn kho, vận hành trên **ít nhất một** trong hai DBMS PostgreSQL hoặc MongoDB. Đồng thời thực nghiệm và so sánh **cả hai DBMS** trên 5 topic: Storage & Management, Indexing, Query Processing, Transaction và Concurrency Control. Kết luận phải dựa trên data model, workload và kết quả đo thực tế, không khẳng định một DBMS tốt hơn trong mọi trường hợp.

**Định nghĩa MVP:** có ít nhất 10 chức năng nghiệp vụ phân biệt và dùng được; hỗ trợ đủ 8 loại query/update bắt buộc; chạy được trên ít nhất một DBMS; có demo được kiểm chứng trên **hai DBMS** cho cả 5 topic; có hướng dẫn setup và seed dữ liệu tái lập được.

**Mục tiêu mở rộng (chưa quyết định):** có DB adapter hoặc bộ chọn DBMS để demo cùng luồng nghiệp vụ web trên cả hai DBMS. Đây **không phải** yêu cầu bắt buộc với application trong PDF; không để mục này cản trở MVP nếu thiếu thời gian.

## 2. Vai trò người dùng và luồng nghiệp vụ (đề xuất)

- **Quản trị cửa hàng:** quản lý sản phẩm, danh mục, tồn kho, kiểm tra đơn hàng và báo cáo.
- **Nhân viên khách hàng/đơn hàng:** tạo hồ sơ khách hàng, đặt/hủy đơn, xem lịch sử.
- **Luồng chính:** quản lý danh mục → duyệt/tìm kiếm sản phẩm → đặt đơn → cập nhật tồn kho theo transaction → xem đơn/báo cáo → thử checkout đồng thời.

Không tích hợp cổng thanh toán thật và không sử dụng thông tin cá nhân nhạy cảm trong dữ liệu demo.

## 3. Functional requirements (12 chức năng đề xuất, không tính login/logout)

| Mã | Chức năng / tiêu chí kiểm thử | Phụ trách web | API dự kiến (nháp) | Thao tác dữ liệu |
|---|---|---|---|---|
| FR01 | Thêm sản phẩm, kiểm tra dữ liệu bắt buộc và lưu thành công | M2 | POST /api/products | INSERT |
| FR02 | Sửa thuộc tính sản phẩm; tải lại xác nhận dữ liệu đã đổi | M2 | PATCH /api/products/:id | UPDATE |
| FR03 | Xóa/ngừng bán sản phẩm; nêu quy tắc khi sản phẩm đã xuất hiện trong đơn | M2 | DELETE /api/products/:id | DELETE |
| FR04 | Xem danh sách và chi tiết sản phẩm theo mã định danh | M2 | GET /api/products/:id | điều kiện đơn |
| FR05 | Tìm/lọc sản phẩm theo danh mục, khoảng giá và tồn kho | M3 | GET /api/products?category=...&minPrice=... | điều kiện kết hợp |
| FR06 | Tạo khách hàng và kiểm tra dữ liệu đầu vào | M2 | POST /api/customers | INSERT |
| FR07 | Cập nhật tồn kho và hiển thị số lượng sau cập nhật | M2 / M5 QA | PATCH /api/inventory/:productId | UPDATE |
| FR08 | Checkout đơn gồm một/nhiều sản phẩm, trừ tồn kho đúng | M4 | POST /api/orders/checkout | transaction |
| FR09 | Hủy đơn đủ điều kiện, hoàn kho nhất quán theo quy tắc đã chốt | M4 | POST /api/orders/:id/cancel | transaction/update |
| FR10 | Xem chi tiết đơn cùng khách hàng và các dòng sản phẩm liên quan | M4 / M3 query | GET /api/orders/:id | JOIN / tương đương `$lookup` |
| FR11 | Tìm khách hàng/sản phẩm theo điều kiện suy ra từ đơn hàng | M3 | GET /api/reports/customer-activity | subquery / tương đương |
| FR12 | Dashboard doanh thu và sản phẩm bán chạy | M3 | GET /api/reports/sales | aggregate |

**Lưu ý:** domain, FR, endpoints và ownership vẫn là **đề xuất**; chốt cùng M2–M5 vào D2. Trong MongoDB, phép toán nghiệp vụ tương đương SQL JOIN/subquery có thể cần aggregation pipeline (`$lookup`, các stage lồng nhau) hoặc phương án phù hợp với document model và phải giải thích rõ. Không được khẳng định cú pháp hoặc cơ chế thực thi của hai DBMS giống nhau.

## 4. Ma trận bao phủ 8 loại truy vấn/cập nhật bắt buộc

| Loại theo đề bài | FR/demo tương ứng | Bằng chứng cần nộp |
|---|---|---|
| a. Insert | FR01 hoặc FR06 | Dữ liệu trước/sau khi lưu và API response |
| b. Delete | FR03 | Xóa/ngừng bán đúng quy tắc; giải thích ngữ nghĩa |
| c. Update | FR02 hoặc FR07 | Cập nhật và truy vấn lại để xác minh |
| d. Query with a single condition | FR04 | Điều kiện lọc, kết quả thực tế và expected result |
| e. Query with a composite condition | FR05 | Tối thiểu hai điều kiện và kết quả dự kiến |
| f. Query with a join | FR10 | PostgreSQL JOIN; MongoDB `$lookup` hoặc cách tương đương được giải thích |
| g. Query with a subquery | FR11 | SQL nested query; MongoDB xử lý nghiệp vụ tương đương và giải thích |
| h. Query with aggregate functions | FR12 | COUNT/SUM/GROUP BY; aggregation tương đương trên MongoDB |

**Cổng kiểm thử:** Member 3 và Leader xác nhận đủ 8 loại bằng **truy vấn chạy được**, không chỉ dựa vào ảnh màn hình frontend.

## 5. Tiêu chí phi chức năng (quy ước nhóm, không phải điểm rubric)

- Có lệnh setup rõ ràng. Không commit đường dẫn tuyệt đối theo máy cá nhân hay secrets lên Git.
- Seed/reset tái lập được với random seed cố định, ghi số bản ghi của cả hai database.
- Bất biến đơn hàng (invariants): tồn kho không âm, không commit đơn dở dang; M4 quy định xử lý hủy đơn và retry.
- Tài liệu hóa phản hồi lỗi API; frontend có trạng thái thành công, input sai, dữ liệu rỗng/loading và thất bại.
- M5 kiểm chứng kết quả thao tác đồng thời và lưu log thô.
- Dữ liệu ví dụ/log không chứa thông tin cá nhân thật.
- Mỗi topic có hướng dẫn chạy và bằng chứng (script, expected vs actual, raw results, screenshot).

## 6. Phụ thuộc và quyết định cần chốt D2–D5

| Quyết định cần đưa ra | Phụ trách | Hạn |
|---|---|---|
| Xác nhận domain E-commerce và phạm vi ≥10 FR | Leader + cả nhóm | D2 |
| Chọn DBMS phục vụ web MVP; cân nhắc adapter hai DB là mục mở rộng | Leader + M2/M4 | D2 |
| Công bố ERD logic, cách embed/reference ở MongoDB và data dictionary | M2 | D5 |
| Chốt version Docker image, Node, seed và môi trường | M2 | D5 |
| Phê duyệt API contract, response/error format | Leader + M2–M4 | D5 |
| Phê duyệt transaction/concurrency invariants | M4 + M5, Leader duyệt | D5 |
| Xác nhận ngữ nghĩa query tương đương trên cả hai DBMS | M3 + M2, Leader duyệt | D8 |

## 7. Nguồn tham khảo

- Đề môn học: `Assignment_HK261_A01.pdf`, trang 1–4, đặc biệt `1.2 và `3.
- PostgreSQL queries: https://www.postgresql.org/docs/current/queries.html
- MongoDB aggregation: https://www.mongodb.com/docs/manual/aggregation/
- MongoDB `$lookup`: https://www.mongodb.com/docs/manual/reference/operator/aggregation/lookup/
