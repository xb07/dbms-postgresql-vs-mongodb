# Hệ Thống Quản Lý Bán Hàng & Tồn Kho (DBMS Sales & Inventory Management)

Hệ thống ứng dụng web quản lý bán hàng và tồn kho nội bộ, xây dựng dựa trên mô hình dữ liệu quan hệ PostgreSQL theo đặc tả bài tập lớn môn Hệ Quản Trị Cơ Sở Dữ Liệu (Assignment Semester 261).

---

## 1. Kiến trúc Tổng quan (Architecture Overview)

Hệ thống được thiết kế theo kiến trúc 3 lớp (3-tier Architecture) tách bạch rõ ràng giữa giao diện, logic nghiệp vụ và tầng lưu trữ:

```
[ Frontend (React + TypeScript + Vite + Tailwind CSS) ]
                   │
                   │ HTTP / REST API (JSON)
                   ▼
[ Backend (FastAPI + psycopg 3 Connection Pool) ]
      ├── routes/       : Xử lý request HTTP & Pydantic validation
      ├── services/     : Nghiệp vụ & Quản lý phạm vi Transaction
      └── repositories/ : Truy cập dữ liệu với parameterized SQL
                   │
                   │ TCP (psycopg 3 pool)
                   ▼
[ Database (PostgreSQL - dbms_sales_app) ]
      ├── 6 Entities   : categories, customers, products, orders, order_items, stock_movements
      └── DB Features  : Constraints, Sequences, Indexes, ACID Transactions
```

---

## 2. Yêu cầu Môi trường (System Requirements)

- **Hệ điều hành:** Windows 10/11, Linux hoặc macOS
- **Python:** Phiên bản `>= 3.10` (khuyến nghị Python 3.11 - 3.14)
- **Node.js:** Phiên bản LTS `>= 20.x` (đã kiểm thử trên Node v24.12.0 & npm 11.x)
- **PostgreSQL:** Phiên bản `>= 15.x` (đã kiểm thử trên PostgreSQL 18)

---

## 3. Cấu trúc Dự án (Project Structure)

```text
e:\dbms/
├── README.md                          # Tài liệu dự án
├── huongdan.md                        # Đặc tả yêu cầu kỹ thuật & hợp đồng API
├── backend/                           # Dịch vụ Backend (FastAPI)
│   ├── requirements.txt               # Thư viện Python
│   ├── .env.example                   # Mẫu cấu hình môi trường backend
│   └── app/
│       ├── main.py                    # Entry point FastAPI, CORS & lifespan
│       ├── core/                      # Cấu hình & quản lý Connection Pool
│       ├── routes/                    # API endpoints (/api/health, ...)
│       ├── schemas/                   # Pydantic models
│       ├── services/                  # Logic nghiệp vụ & Transaction
│       └── repositories/              # Parameterized SQL queries
├── frontend/                          # Giao diện người dùng (React 19 + TypeScript + Vite)
│   ├── package.json                   # Thư viện & scripts
│   ├── tsconfig.json                  # Cấu hình TypeScript root
│   ├── tsconfig.app.json              # Cấu hình TypeScript cho client (src/)
│   ├── tsconfig.node.json             # Cấu hình TypeScript cho Vite config
│   ├── vite.config.ts                 # Cấu hình Vite & Tailwind CSS
│   ├── .env.example                   # Mẫu biến môi trường API base URL
│   └── src/
│       ├── App.tsx                    # React Router cấu hình 6 module
│       ├── main.tsx                   # Entry point React
│       ├── index.css                  # Tailwind CSS imports
│       ├── components/                # DashboardLayout & Sidebar (.tsx)
│       ├── pages/                     # 6 Trang chức năng chính (.tsx)
│       ├── services/                  # Axios API client (.ts)
│       └── types/                     # Type definitions (.ts)
└── DBMS_BTL_29_TEST/                  # Bộ mã nguồn thực nghiệm 29 test case DBMS
```

---

## 4. Hướng dẫn Cài đặt & Chạy Development Server

### 4.1. Khởi chạy Backend (FastAPI)

1. Mở terminal tại thư mục `backend/`:
   ```bash
   cd backend
   ```

2. Tạo môi trường ảo Python (khuyến nghị):
   ```bash
   python -m venv venv
   # Kích hoạt trên Windows PowerShell:
   .\venv\Scripts\Activate.ps1
   ```

3. Cài đặt các thư viện cần thiết:
   ```bash
   pip install -r requirements.txt
   ```

4. Cấu hình biến môi trường:
   ```bash
   cp .env.example .env
   # Điều chỉnh thông tin DB_USER, DB_PASSWORD, DB_NAME nếu cần
   ```

5. Khởi động server FastAPI:
   ```bash
   uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
   ```

6. Kiểm tra hoạt động:
   - API Docs (Swagger UI): `http://localhost:8000/docs`
   - Health Check Endpoint: `http://localhost:8000/api/health`

---

### 4.2. Khởi chạy Frontend (React + Vite)

1. Mở terminal tại thư mục `frontend/`:
   ```bash
   cd frontend
   ```

2. Cài đặt dependencies:
   ```bash
   npm install
   ```

3. Cấu hình biến môi trường API:
   ```bash
   cp .env.example .env
   # Mặc định VITE_API_BASE_URL=http://localhost:8000
   ```

4. Khởi chạy development server:
   ```bash
   npm run dev
   ```

5. Mở trình duyệt tại: `http://localhost:5173`

---

## 5. Danh mục 6 Module Giao diện (Navigation Routes)

| Tuyến đường (Route) | Module chức năng | Mô tả theo đặc tả huongdan.md |
|---|---|---|
| `/` | **Tổng quan** | Bảng điều khiển kiểm tra kết nối API và tóm tắt hiện trạng |
| `/products` | **Sản phẩm** | Tra cứu, lọc kết hợp, thêm/sửa/xóa sản phẩm (FR01 - FR05) |
| `/customers` | **Khách hàng** | Hồ sơ khách hàng, email duy nhất, lịch sử đơn mua (FR06) |
| `/orders` | **Đơn hàng** | Tạo đơn an toàn nguyên tử (FR07) & xem chi tiết JOIN (FR08) |
| `/stock` | **Kho hàng** | Nhập hàng RECEIPT (FR09), điều chỉnh tồn (FR10), lịch sử (FR11) |
| `/reports` | **Báo cáo** | Doanh thu theo ngày & khách hàng chi tiêu vượt mức (FR12) |

