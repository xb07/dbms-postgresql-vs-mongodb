# DBMS Sales & Inventory Management

Website nội bộ cho nhân viên bán hàng và quản lý kho, xây dựng trên bộ dữ liệu quan hệ của đồ án DBMS Semester 261. Ứng dụng bao phủ 12 chức năng FR01–FR12: tra cứu và quản lý sản phẩm/khách hàng, tạo và tra cứu đơn, nghiệp vụ kho, cùng báo cáo doanh thu và khách hàng giá trị cao.

## Công nghệ và kiến trúc

- PostgreSQL lưu sáu bảng nghiệp vụ.
- Backend: Python, FastAPI, Pydantic, psycopg 3 và psycopg pool.
- Frontend: React 19, TypeScript, Vite, Axios và Tailwind CSS.
- Frontend gọi REST API JSON; chỉ backend kết nối PostgreSQL.
- Backend tổ chức route, schema, service và repository. Service điều phối nghiệp vụ và transaction; repository thực hiện SQL có tham số.

```text
backend/
  app/core/          cấu hình và connection pool
  app/routes/        HTTP routes
  app/schemas/       request/response models
  app/services/      nghiệp vụ và transaction
  app/repositories/  truy vấn PostgreSQL
  migrations/        schema cơ sở, sequence/default và index
  tests/             unittest, route tests và PostgreSQL integration tests
frontend/src/
  components/        layout và điều hướng
  pages/             overview, products, customers, orders, stock, reports
  services/          Axios client và API functions
  types/             TypeScript API types
```

## Yêu cầu

- PostgreSQL đang chạy và có thể truy cập từ backend.
- Python 3.10 trở lên.
- Node.js LTS tương thích Vite 8 và npm.
- Trên Windows, dùng PowerShell và PostgreSQL command-line tools (`createdb`, `psql`) nếu cần tạo/import database.

## Database và migrations

Tạo database riêng cho ứng dụng, mặc định là `dbms_sales_app`. Không cấu hình ứng dụng hoặc migration runner trỏ tới `dbms_sales_btl`.

```powershell
createdb -U postgres dbms_sales_app
```

Bộ dữ liệu và thực nghiệm gốc đã được bổ sung tại [benchmarks](benchmarks/README.md). Giải nén dữ liệu theo hướng dẫn tại đó trước khi import vào **database ứng dụng mới** theo hướng dẫn của nhóm. Một số file schema gốc có thể chứa lệnh xóa/tạo bảng; chỉ chạy chúng trên database mới, rỗng, được dành riêng cho ứng dụng. Không import lại vào database đang có dữ liệu cần giữ.

Sau khi import schema và dataset đầy đủ vào database ứng dụng, chạy migration runner từ thư mục `backend` theo các bước cài backend bên dưới. Migration 001 tạo bảng nếu chưa có; 002 gắn sequence/default và căn sequence theo ID hiện có; 003 tạo index ứng dụng. Runner ghi các migration đã áp dụng vào `schema_migrations` và bỏ qua chúng ở lần chạy sau.

Runner không tự tạo database và không nạp dataset. Migration 001–003 trong repository không chứa `DROP TABLE`, nhưng luôn xác nhận `DB_NAME` trước khi chạy migration. Migration 002 hiện gọi `setval(..., COALESCE(MAX(id), 0))`; PostgreSQL sequence mặc định bắt đầu từ 1, nên quy trình này giả định các bảng có sequence đã được nạp ID dương. Hãy import dataset đầy đủ trước khi chạy runner; không coi runner hiện tại là bootstrap cho database hoàn toàn rỗng. Dữ liệu gốc được đóng gói trong `benchmarks/DBMS_BTL_29_TEST/00_DU_LIEU/data_50000.zip`.

## Backend

```powershell
Set-Location backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
# Đặt thông tin kết nối trong backend/.env; không commit file này.
python migrations/run_migrations.py
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

API docs: `http://localhost:8000/docs`

Health: `http://localhost:8000/api/health`

Nếu PowerShell chặn activate script, gọi trực tiếp interpreter của môi trường:

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe migrations/run_migrations.py
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

## Frontend

Mở terminal thứ hai:

```powershell
Set-Location frontend
npm install
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
# Mặc định VITE_API_BASE_URL=http://localhost:8000.
npm run dev
```

Mở `http://localhost:5173`. Backend CORS mặc định cho phép `localhost:5173` và `127.0.0.1:5173`; chỉnh `CORS_ORIGINS` trong backend `.env` nếu đổi origin.

Build production và TypeScript check:

```powershell
npm run build
```

## Chức năng theo module

| Route | Chức năng |
|---|---|
| `/` | Tổng quan và trạng thái kết nối API |
| `/products` | FR01 tìm SKU/tên và phân trang; FR02 lọc kết hợp; FR03 tạo; FR04 sửa thông tin không sửa tồn; FR05 xóa khi chưa có tham chiếu |
| `/customers` | FR06 tạo/sửa hồ sơ theo ID và xem lịch sử mua. Không có API danh sách/tìm khách hàng |
| `/orders` | FR07 tạo đơn nhiều mặt hàng; FR08 tìm đơn, lọc và xem chi tiết |
| `/stock` | FR09 nhập; FR10 điều chỉnh tăng/giảm; FR11 lịch sử biến động |
| `/reports` | FR12 doanh thu COMPLETED theo ngày và khách có tổng mua vượt ngưỡng |

## API chính

- Products: `GET /api/products` (`keyword`, `category_id`, `min_price`, `max_price`, `in_stock`, `page`, `page_size`); `GET/PATCH/DELETE /api/products/{product_id}`; `POST /api/products`.
- Customers: `POST /api/customers`; `GET/PATCH /api/customers/{customer_id}`; `GET /api/customers/{customer_id}/orders`.
- Orders: `POST /api/orders`; `GET /api/orders` (`status`, `customer_id`, `start_date`, `end_date`, `page`, `page_size`); `GET /api/orders/{order_id}`.
- Stock: `POST /api/stock/receipts`; `POST /api/stock/adjustments`; `GET /api/stock/movements` (`product_id`, `start_date`, `end_date`, `movement_type`, `reference_code`, `page`, `page_size`).
- Reports: `GET /api/reports/revenue` (`start_date`, `end_date`); `GET /api/reports/top-customers` (`min_total_vnd`, `page`, `page_size`).

Create endpoints trả 201; cập nhật trả 200; xóa sản phẩm thành công trả 204. Lỗi payload trả 422, không tìm thấy tài nguyên trả 404, xung đột như SKU/email trùng hoặc thiếu tồn trả 409.

## Tests và kiểm tra

Backend dùng `unittest`; chạy từ thư mục `backend`:

```powershell
python -m unittest discover -s tests -v
```

Một số test cần PostgreSQL, schema, category data và cấu hình `backend/.env`. Chúng tạo bản ghi thử riêng rồi dọn khi kết thúc. Chỉ chạy trên database ứng dụng có thể dùng để test; tuyệt đối không đặt database benchmark làm test target.

Không có frontend unit/E2E test script trong `frontend/package.json`. `npm run build` chạy TypeScript project build rồi Vite production build. Kết quả được báo cáo gần nhất trước lần cập nhật tài liệu: 46 backend tests pass, TypeScript và frontend production build pass. Browser E2E chưa được xác minh.

## Giới hạn đã biết

- Không có đăng nhập/phân quyền; chỉ dùng trong môi trường demo/nội bộ tin cậy.
- Chưa có idempotency key cho POST order; không retry mù khi kết quả commit chưa rõ.
- Không có customer list/search; hồ sơ được tải bằng customer ID.
- Không hỗ trợ sửa/hủy/chuyển trạng thái đơn.
- Đơn tạo mới ở trạng thái `COMPLETED` và trừ tồn; `stock_movements` chỉ ghi RECEIPT, ADJUST_IN, ADJUST_OUT, không phải sổ đầy đủ các lần bán.
- Browser-based E2E chưa được chạy.
- Dataset gốc mức 50.000 đơn đã có trong [benchmarks](benchmarks/README.md); cần giải nén trước khi import.
- Migration 002 giả định các bảng có sequence đã có ID; database trống cần quy trình seed phù hợp trước khi chạy migration runner.

## Tài liệu liên quan

- [HANDOFF.md](HANDOFF.md): ghi chú kỹ thuật bàn giao.
- [DEMO_GUIDE.md](DEMO_GUIDE.md): chuẩn bị và trình bày demo.
- [huongdan.md](huongdan.md): đặc tả/đề xuất ban đầu; khi có khác biệt về API, dùng source và hợp đồng hiện tại được mô tả trong README/HANDOFF.


## Bộ thực nghiệm và minh chứng đã lưu

- [Bộ 29 kịch bản PostgreSQL–MongoDB và hướng dẫn khôi phục dữ liệu/ảnh](benchmarks/README.md).
- [Kết quả thực nghiệm gốc và QA web/backend](evidence/README.md).
- [QA web bổ sung 30/11/2026](evidence/web-qa/2026-11-30-recheck.md): nhập kho, đơn nhiều mặt hàng, vượt tồn, hai tab tranh lượng tồn cuối và phản hồi validation 422.
- [Log kiểm thử backend 30/11/2026](evidence/backend-tests/2026-11-30-nonintegration.log): 42/42 test không cần DB thật PASS; 19 integration chưa chạy lại. Kết quả này tách biệt với 46 PASS lịch sử ở phần trên.

Dữ liệu/ảnh thực nghiệm được nén trong các ZIP theo chủ đề để giữ gọn cây mã nguồn; script và log văn bản xem được trực tiếp. `UPLOAD_MANIFEST.json` ghi SHA-256 các file bổ sung. Việc bổ sung tài liệu không thay đổi mã web hoặc xác nhận SHA đang chạy trên Render.

