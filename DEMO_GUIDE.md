# Demo Guide — 8–10 phút

## Trước buổi demo

1. Dùng PostgreSQL database ứng dụng riêng `dbms_sales_app`; xác nhận dataset và migration đã sẵn sàng. Không dùng database benchmark.
2. Tạo trước một khách demo với email duy nhất và hai sản phẩm SKU có prefix riêng, ví dụ `DEMO-261-<nhóm>-A/B`. Ghi lại customer ID, product ID và tồn kho ban đầu.
3. Chọn một category đang tồn tại. Nhập tồn cho hai sản phẩm qua `/stock` để đủ cho đơn thành công; giữ một sản phẩm có tồn nhỏ để trình diễn thiếu hàng.
4. Ghi lại ID đơn và mã tham chiếu movement do response sinh. Chụp ảnh màn hình từ lần chạy thật để dự phòng mất mạng; không dùng dữ liệu giả làm minh chứng.
5. Xác nhận `.env` trỏ `DB_NAME=dbms_sales_app`; không ghi password lên slide hoặc tài liệu.

## Khởi động

PostgreSQL phải chạy trước. Sau đó mở hai PowerShell terminal.

Terminal backend:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Terminal frontend:

```powershell
cd frontend
npm install
npm run dev
```

Mở `http://localhost:5173`; kiểm tra overview/API health trước khi bắt đầu. Có thể mở `http://localhost:8000/docs` để minh họa endpoint nếu giao diện cần dự phòng.

## Trình tự walkthrough

| Thời gian | Màn hình/thao tác | Kỳ vọng |
|---|---|---|
| 0:00–0:45 | Tổng quan | Giới thiệu luồng bán hàng/kho và PostgreSQL. |
| 0:45–2:00 | `/products` | FR01 tìm SKU hoặc tên, chuyển trang; FR02 kết hợp category, khoảng giá và còn hàng. Tạo một sản phẩm demo; thử giá 0 để thấy validation (FR03). Sửa tên/giá và xác nhận tồn không đổi (FR04). Xóa sản phẩm chưa tham chiếu; sản phẩm đã có movement/order bị chặn (FR05). |
| 2:00–2:45 | `/customers` | Tạo khách demo, tải hồ sơ theo ID, sửa một trường, xem lịch sử đang rỗng (FR06). |
| 2:45–4:00 | `/stock` | Nhập hàng vào hai SKU demo và chỉ ra số tồn trước/sau cùng mã RECEIPT (FR09). Thực hiện ADJUST_IN và ADJUST_OUT; thử giảm nhiều hơn tồn để nhận lỗi và xác nhận tồn không âm (FR10). Lọc movement theo product/type/reference (FR11). |
| 4:00–6:15 | `/orders` | Chọn khách theo ID, tìm hai sản phẩm, tạo đơn nhiều dòng. Nêu rõ preview chỉ tham khảo; server lấy giá và tính tổng. Sau đó thử đơn vượt tồn: nhận lỗi 409, không tạo đơn một phần và tồn không đổi (FR07). |
| 6:15–7:15 | `/orders` | Lọc đơn vừa tạo theo khách/trạng thái/ngày; mở chi tiết để xem khách, sản phẩm, giá lúc mua và line total (FR08). |
| 7:15–8:30 | `/reports` | Chọn ngày theo giờ Việt Nam có đơn demo để xem doanh thu COMPLETED (FR12). Thử ngưỡng tổng mua và phân trang danh sách khách giá trị cao. |
| 8:30–9:00 | Kết thúc | Nhắc lại transaction và constraint; nêu giới hạn browser E2E/idempotency nếu được hỏi. |

## Gợi ý dữ liệu và kết quả

- Dùng email/SKU mới có tag của nhóm và chỉ sửa/xóa bản ghi vừa tạo.
- Ví dụ an toàn: tạo hai SKU demo, nhận 5 đơn vị mỗi sản phẩm; tạo order với 1–2 đơn vị mỗi dòng. Ghi lại giá server trả để đối chiếu `total_vnd = SUM(line_total_vnd)`.
- Để trình diễn rollback thiếu hàng, giữ tồn của một SKU nhỏ hơn số lượng request. Gửi đơn có cả SKU đủ hàng và SKU thiếu hàng; kỳ vọng HTTP 409, không có order mới và tồn của cả hai SKU giữ nguyên.
- Trong lịch sử kho, đối chiếu `stock_before`, `quantity`, `stock_after` và `reference_code` từ response/database. Order deduction không tạo movement SALE.
- Báo cáo doanh thu dùng ngày theo `Asia/Ho_Chi_Minh`, chỉ tính đơn COMPLETED. Báo cáo khách hàng so sánh tổng completed order với ngưỡng nghiêm ngặt `>`; danh sách có pagination nên khách demo có thể ở trang sau.

## Dọn dữ liệu demo

Ưu tiên giữ một danh sách chính xác các ID đã tạo. Sau demo, xóa theo thứ tự FK trong **database ứng dụng**: order_items của order demo → orders demo → stock_movements của product demo → products demo → customer demo. Chỉ chạy cleanup với ID đã ghi lại và xác nhận `DB_NAME=dbms_sales_app`; xóa product qua UI chỉ thành công nếu chưa có tham chiếu.

Mẫu SQL tham khảo; thay placeholder bằng ID demo đã ghi lại, không chạy nguyên trạng:

```sql
BEGIN;
DELETE FROM order_items WHERE order_id IN (<demo_order_ids>);
DELETE FROM orders WHERE order_id IN (<demo_order_ids>);
DELETE FROM stock_movements WHERE product_id IN (<demo_product_ids>);
DELETE FROM products WHERE product_id IN (<demo_product_ids>);
DELETE FROM customers WHERE customer_id IN (<demo_customer_ids>);
COMMIT;
```

Nếu có constraint/error bất ngờ, `ROLLBACK` thay vì mở rộng điều kiện xóa. Không xóa dữ liệu cũ theo thời gian, category, hoặc ID range; không reset sequence. Kiểm tra lại các ID/SKU/email demo đã ghi trước khi kết thúc.

## Dự phòng khi demo lỗi

- Nếu frontend không gọi được API: kiểm tra PostgreSQL, `backend/.env`, backend health `/api/health`, `frontend/.env` (`VITE_API_BASE_URL`) và CORS origin; sửa cấu hình rồi tải lại trang.
- Nếu PostgreSQL hoặc mạng không thể khôi phục: dùng screenshot/ghi chú đã chụp từ lần chạy thật, trình bày API contract trên `/docs` nếu backend còn hoạt động, và giải thích phần nào đang ngoại tuyến. Không tuyên bố thao tác offline là thành công hoặc dùng bản ghi giả như dữ liệu thật.
- Không chạy lại import schema gốc hay migration lên một database khác để chữa lỗi trong lúc trình bày.
