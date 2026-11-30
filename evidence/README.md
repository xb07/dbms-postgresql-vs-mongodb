# Kết quả và minh chứng

## Thực nghiệm hai DBMS

Bộ kết quả gốc nằm trong [benchmarks/DBMS_BTL_29_TEST/07_KET_QUA](../benchmarks/DBMS_BTL_29_TEST/07_KET_QUA), kèm kết quả bổ sung trong `benchmarks/DBMS_BTL_29_TEST/ket_qua`. Dùng [hướng dẫn khôi phục](../benchmarks/README.md) để giải nén và kiểm đủ 326 file gốc. Đây là kết quả từ ZIP nhóm cung cấp, không phải lần chạy mới trên máy lưu repo.

## QA web

[Ma trận nghiệm thu 18/11/2026](web-qa/QA_Nghiem_thu_DBMS_Sales_2026-11-18.xlsx): 53 ca, 50 PASS, 2 FAIL, 1 BLOCKED. Giữ nguyên dữ liệu lịch sử.

[Kiểm tra bổ sung 30/11/2026](web-qa/2026-11-30-recheck.md): kiểm tra tập trung trên web Render, có thao tác tạo dữ liệu QA riêng được chủ dự án cho phép; không phải chạy lại toàn bộ 53 ca.

## Backend

[Log 30/11/2026](backend-tests/2026-11-30-nonintegration.log): 42 test không cần PostgreSQL thật PASS; source ứng dụng được kiểm tra ở commit `b8e521c2503e1c0b451bebdb22136aa4fc31dbbd`. Gồm route tests dùng service giả, repository dùng kết nối ghi nhận SQL và lifecycle dùng mock.

Còn 19 integration test PostgreSQL chưa chạy lại do môi trường kiểm tra chặn socket cần cho PostgreSQL cục bộ. Không ghi 61/61 PASS. Số 46 backend PASS trong README/HANDOFF cũ là kết quả lịch sử riêng.

## Giới hạn

- QA-01 về múi giờ đã PASS khi kiểm lại; QA-02 về thông báo ngày đảo vẫn FAIL.
- API từ chối `reference_code` do client gửi với 422, chưa chứng minh ràng buộc UNIQUE/replay tại DB.
- Hai tab tranh lượng tồn cuối chỉ là một lượt kiểm tra chức năng, không phải benchmark tải hay chứng minh transaction chắc chắn chồng lấn tại DB.
- Chưa xác nhận commit đang phục vụ trên Render; health/OpenAPI chỉ công bố version `1.0.0`.
- Chưa chạy E2E tự động toàn bộ ứng dụng.
