# Technical Handoff — DBMS Sales App

## Trạng thái

FR01–FR12 đã được triển khai. FINAL-01 chốt subquery FR12, HTTP 409 cho thiếu tồn, và serialize BIGINT an toàn. FINAL-02 đã kiểm tra API workflows trên `dbms_sales_app`; số hàng sáu bảng được xác nhận không đổi sau cleanup. Source/tests xác nhận transaction và concurrency. Browser E2E chưa xác minh.

Latest reported checks trước cập nhật tài liệu: backend **46 tests passed**, frontend TypeScript/build pass. Docs-only task không chạy lại integration suite.

## Modules và endpoints

- FR01–FR05 Products: `GET /api/products` (`keyword`, `category_id`, `min_price`, `max_price`, `in_stock`, `page`, `page_size`), `GET /api/products/{product_id}`, `POST /api/products`, `PATCH /api/products/{product_id}`, `DELETE /api/products/{product_id}`.
- FR06 Customers: `POST /api/customers`, `GET/PATCH /api/customers/{customer_id}`, `GET /api/customers/{customer_id}/orders`. Không có danh sách/tìm khách hàng.
- FR07–FR08 Orders: `POST /api/orders` với `customer_id` và `items[{product_id, quantity}]`; `GET /api/orders` lọc `status`, `customer_id`, `start_date`, `end_date` cùng pagination; `GET /api/orders/{order_id}`.
- FR09–FR11 Stock: `POST /api/stock/receipts`; `POST /api/stock/adjustments` nhận `ADJUST_IN`/`ADJUST_OUT`; `GET /api/stock/movements` lọc product/date/type/reference và phân trang.
- FR12 Reports: `GET /api/reports/revenue?start_date=...&end_date=...`; `GET /api/reports/top-customers?min_total_vnd=...&page=...&page_size=...`.
- HTTP behavior: create 201, update 200, delete 204; validation 422, missing resource 404, conflict/insufficient stock 409.

## Data model

Sáu bảng nghiệp vụ: `categories`, `customers`, `products`, `orders`, `order_items`, `stock_movements`.

- `categories` 1:N `products`.
- `customers` 1:N `orders`.
- `orders` 1:N `order_items`; `products` 1:N `order_items`.
- `products` 1:N `stock_movements`.
- Giá và tổng tiền lưu BIGINT VND; timestamp dùng `TIMESTAMPTZ`; stock là INTEGER có constraint không âm.
- FK/check/unique constraints nằm trong schema. Migration 003 thêm index truy vấn orders, order_items, products và stock_movements.

## Transaction-sensitive behavior

- **FR07 order:** service dùng cùng transaction/connection, khóa product rows theo ID tăng dần, đọc giá từ DB, kiểm tra đủ tồn, ghi order/items và trừ tồn. Thiếu hàng trả 409; exception rollback transaction. Stock deductions không tạo `stock_movements` theo quy ước hiện tại.
- **FR09 receipt / FR10 adjustment:** khóa product row `FOR UPDATE`, tính tồn trước/sau, cập nhật product và insert movement trên cùng connection/transaction. `ADJUST_OUT` không cho tồn âm.
- **FR12:** daily revenue chỉ tính `COMPLETED`; high-value query có `customer_id IN (SELECT ...)`, nhóm theo customer và dùng `HAVING SUM(total_vnd) > threshold` ở cả count/data filtering.
- Tất cả truy vấn nhận input dùng bind parameters. Không dùng `MAX(id)+1` trong request.

## Money API contract

Các giá trị tiền nằm trong miền integer an toàn của JavaScript được JSON serialize thành number. Giá trị lớn hơn được serialize thành chuỗi thập phân để giữ chính xác; frontend nhận `number | string`, chuyển sang `BigInt` khi format hoặc tính preview. Response tiền gồm `price_vnd`, order totals/line prices, purchase-history totals và report totals. Request price/threshold vẫn do server validate.

## Migrations và an toàn dữ liệu

`backend/migrations/run_migrations.py` đọc SQL theo thứ tự tên file và theo dõi `schema_migrations`:

1. `001_baseline_schema.sql`: tạo sáu bảng nếu chưa có.
2. `002_add_sequences_and_defaults.sql`: sequence/default cho customers, products, orders, order_items, stock_movements; căn theo ID hiện tại.
3. `003_add_application_indexes.sql`: index ứng dụng.

Chạy từ `backend/` sau khi `backend/.env` trỏ đúng database ứng dụng:

```powershell
python migrations/run_migrations.py
```

Runner không tự tạo database hoặc import dataset. Luôn kiểm tra `DB_NAME`; không chạy trên `dbms_sales_btl`. Nếu cần import schema/dataset gốc, chỉ làm trong database ứng dụng mới, rỗng, trước khi dùng runner để căn sequence. Repository không chứa bộ dataset gốc. Migration 002 dùng `COALESCE(MAX(id), 0)` cho `setval`, nên hiện giả định các bảng có sequence đã có ID dương; database rỗng cần seed phù hợp trước khi chạy runner. Không reset sequence và không chạy lại script schema gốc có `DROP TABLE` lên database cần giữ.

## Kiểm thử và mức độ xác minh

- Test files: `backend/tests/test_products.py`, `test_customers.py`, `test_orders.py`, `test_stock.py`, `test_reports.py`, `test_money_serialization.py`.
- Có route/schema tests và PostgreSQL integration cho order, receipt/adjustment, movement history, revenue/high-value report; transaction rollback và concurrency được kiểm tra trong stock/order tests.
- Latest reported backend result: 46 pass. Latest reported frontend result: `npm run build` pass (TypeScript + Vite).
- FINAL-02 thực hiện API walkthrough live trên `dbms_sales_app`; test records được cleanup, row counts sáu bảng trước/sau bằng nhau. Frontend/backend HTTP availability và CORS preflight đã được kiểm tra.
- **Browser E2E was not verified.** Không có browser automation tool trong môi trường kiểm tra.

## Giới hạn và quy ước

- **Idempotency key support was not implemented.** Không tự retry POST order sau timeout/connection loss có outcome commit không rõ.
- Không có customer listing/search, auth, order edit/cancel/status transition hoặc stock movement type SALE.
- Giữ nguyên các ID/data gốc. `stock_movements` không phản ánh mọi lần bán.
- **The benchmark database `dbms_sales_btl` must not be modified.**
- **The original dataset must be preserved.** Chỉ cleanup bản ghi tạo bởi test/demo bằng ID/SKU/email riêng.
- Không đưa `.env`, password, token, local absolute path hoặc dữ liệu benchmark vào commit.

## Run locally

Backend dependencies: `python -m pip install -r requirements.txt`; run `uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload` from `backend/`. Frontend: `npm install`, copy `frontend/.env.example` to `.env`, then `npm run dev` from `frontend/`. Detailed setup: [README.md](README.md); presentation flow: [DEMO_GUIDE.md](DEMO_GUIDE.md).
