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

## Final pre-deployment handoff — 2026-11-11

### Deployment verdict

**DO NOT DEPLOY.** The final read-only review found two unresolved backend readiness blockers. No Render deployment, commit, or push has been performed.

### Blocking issues

1. `backend/app/core/database.py`: the pool is constructed with `open=True`, which starts connection work in the background. Pool construction exceptions are logged and caught, and startup can complete without a confirmed usable connection. Required environment setting validation alone does not verify connectivity.
2. `backend/app/routes/health.py`: `/api/health` returns a static healthy response and does not inspect the connection pool or PostgreSQL. Render can mark the service healthy while Neon is unavailable.

### Completed pre-deployment changes

- `frontend/src/services/api.ts`: centralized Axios base URL; development falls back to `http://localhost:8000`; production throws if `VITE_API_BASE_URL` is absent.
- `frontend/public/_redirects`: added `/* /index.html 200` for static-site SPA routing. The existing `frontend/dist/_redirects` was observed to contain the rule.
- `backend/app/core/config.py`: `DEBUG` now defaults to false; wildcard CORS origins are rejected when credentials are enabled.
- `backend/app/core/database.py`: required connection configuration is evaluated before the recoverable pool-construction block. This does not establish database connectivity; see blockers above.

The final code review itself was read-only and made no code changes.

### Working-tree changes and preservation

Files changed by the pre-deployment preparation:

- `backend/app/core/config.py`
- `backend/app/core/database.py`
- `frontend/src/services/api.ts`
- `frontend/public/_redirects` (new)

`frontend/package-lock.json` was already modified in the working tree before the pre-deployment task and must be preserved. Do not discard or overwrite it. During this final handoff update, only this documentation file is being edited.

### Render settings to use after blockers are resolved

**Frontend Static Site**

- Root Directory: `frontend`
- Build Command: `npm ci && npm run build`
- Publish Directory: `dist`
- Environment: `VITE_API_BASE_URL=<backend Render URL>`; set it before the frontend build.

**Backend Web Service**

- Root Directory: `backend`
- Build Command: `pip install -r requirements.txt`
- Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Health Check Path: `/api/health` (currently liveness only; resolve the readiness blocker before relying on it).
- Environment: `DEBUG=False`, `DB_TARGET=neon`, `NEON_DB_HOST=<redacted>`, `NEON_DB_PORT=5432` (or the actual configured port), `NEON_DB_NAME=<redacted>`, `NEON_DB_USER=<redacted>`, `NEON_DB_PASSWORD=<redacted>`, and `CORS_ORIGINS=<exact frontend Render origin, no trailing slash>`. Render supplies `PORT`. Optional pool settings are `DB_POOL_MIN_SIZE` (default 2) and `DB_POOL_MAX_SIZE` (default 10).

Do not guess service URLs or put secrets in this file. Set CORS to the actual frontend origin after Render provides it.

### Validation already obtained

- Frontend TypeScript and Vite production build passed using an isolated temporary copy installed from the existing lockfile; a second build with a simulated `VITE_API_BASE_URL` also passed.
- Frontend lint completed with seven React hook warnings.
- Backend safe tests: 8 configuration tests and 2 money-serialization tests passed; Python compilation passed; `pip check` found no broken requirements.
- An earlier mocked health/CORS check returned HTTP 200 and accepted local and simulated production origins. The database pool was mocked, so this did not verify Neon connectivity.
- Earlier full audit: no full database integration suite was run in this pre-deployment pass to avoid destructive tests against shared Neon. No migrations were run.

### Still unverified

- Startup behavior when the configured database is unreachable.
- A successful connection to the actual Neon project.
- Whether Render health checks detect database readiness after the readiness strategy is implemented.
- Full backend integration tests against a safe isolated/local database.
- Browser E2E and real frontend-to-backend CORS on Render.
- Actual Render deployment.

### Next-session sequence

1. Review and implement a pool startup/readiness strategy that cannot complete startup as healthy without a usable required database connection; preserve local development behavior.
2. Decide whether to separate liveness and readiness endpoints or make the configured Render health endpoint check readiness.
3. Add focused mocked or isolated tests for successful pool startup, connection failure, health/readiness behavior, and pool shutdown. Never run destructive tests against shared Neon or modify benchmark database `dbms_sales_btl`.
4. Run the safe backend suite, then the complete integration suite only against an explicitly safe isolated/local database. Re-run `npm ci`, frontend build, and lint.
5. Perform a final code review and verify production environment values without exposing secrets.
6. Only after both blockers are resolved and verified, create/configure the Render services with the settings above and proceed with deployment.
