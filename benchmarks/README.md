# Bộ thực nghiệm PostgreSQL và MongoDB

Bản lưu từ gói `DBMS_BTL_29_TEST(2).zip` do nhóm cung cấp. Giữ nguyên script, dữ liệu và kết quả gốc; việc đưa lên kho không có nghĩa là các test được chạy lại ngày 30/11/2026.

## Nội dung

- [DBMS_BTL_29_TEST](DBMS_BTL_29_TEST): 29 kịch bản chính thuộc năm chủ đề: DS01–DS04, IDX01–IDX04, QP01–QP08, TR01–TR06, CC01–CC07.
- `06_Recovery`: bài Recovery tùy chọn, không tính trong 29 kịch bản.
- `00_DU_LIEU`: schema, lệnh import/validate và dữ liệu tương đương PostgreSQL/MongoDB mức **50.000 đơn**. Bộ này không chứa tier 1.000/10.000.
- `07_KET_QUA/*.zip`: các gói kết quả theo từng chủ đề, giữ thư mục kết quả thực nghiệm gốc, gồm ảnh, log và kết quả có cấu trúc. Tải và giải nén để xem toàn bộ.
- `ket_qua`: các kết quả bổ sung đã có trong ZIP nguồn.
- [MANIFEST_ORIGINAL.json](DBMS_BTL_29_TEST/MANIFEST_ORIGINAL.json): kích thước và SHA-256 của đủ 326 file gốc để đối chiếu sau giải nén.

## Khôi phục dữ liệu và ảnh kết quả

Sau khi clone hoặc tải toàn bộ repo, mở PowerShell tại thư mục gốc:

```powershell
Set-Location benchmarks\DBMS_BTL_29_TEST
Expand-Archive -LiteralPath .\00_DU_LIEU\data_50000.zip -DestinationPath .\00_DU_LIEU -Force
Get-ChildItem .\07_KET_QUA\*.zip | ForEach-Object { Expand-Archive -LiteralPath $_.FullName -DestinationPath . -Force }
py -3 .\verify_original.py
```

Các gói nén giữ cấu trúc `data/50000/...` và `07_KET_QUA/...`; không di chuyển file CSV/JSONL ra khỏi cấu trúc này. Script kiểm tra chỉ đọc file và kiểm SHA-256, không kết nối DB.

Tiếp theo đọc [hướng dẫn nhập dữ liệu và lab](DBMS_BTL_29_TEST/00_HUONG_DAN_NHAP_DU_LIEU_VA_LAB.md), rồi hướng dẫn tại từng chủ đề. Đây là bộ thao tác thủ công qua pgAdmin/Compass; Python chỉ điều phối CC01–CC03, không phải bộ tự động chạy cả 29 test.

## Phân biệt hai database

- `dbms_sales_btl`: database thực nghiệm cho PostgreSQL và MongoDB; LAB dùng schema/collection riêng.
- `dbms_sales_app`: database ứng dụng web. Mã web nằm ở `backend` và `frontend` tại gốc repo.

Script import benchmark có thể xóa/tạo lại các bảng. Chỉ dùng trên database lab đã được dành riêng; không chạy vào database ứng dụng đang triển khai. Không commit `.env`, mật khẩu, DSN có mật khẩu hoặc dữ liệu ngoài phạm vi QA.

Kết quả QA web và kiểm thử backend được lưu riêng tại [evidence](../evidence/README.md); không cộng số ca QA web với số test benchmark/backend.
