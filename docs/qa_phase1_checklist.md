# Checklist QA Phase 1 / Design Freeze — D8

**Phụ trách:** Leader; từng topic owner cung cấp bằng chứng. Liên quan Issues #1–#5.
**Trạng thái:** Checklist đã được chuẩn bị; các ô chưa được đánh dấu hoàn thành chỉ vì tài liệu đã tồn tại.

## A. Điều phối nhóm (Leader)
- [ ] Cả 5 thành viên có quyền truy cập repository; các GitHub Issue đã gán assignee.
- [ ] Trạng thái cột trên Project Board phản ánh tiến độ thật, không chỉ dựa trên ô checkbox.
- [ ] Mọi người hiểu Issue, deadline, quy trình PR và vị trí lưu evidence.
- [ ] Chốt ngày D1 trên lịch, checkpoint D8 và quy ước múi giờ/giờ kết thúc ngày.
- [ ] Lưu meeting minute của buổi kickoff/design freeze tại `docs/meeting-minutes/`.
- [ ] PR #16 (quy trình nhóm) được thành viên khác review trước khi merge nếu phù hợp; không tự động merge.

## B. Dữ liệu và môi trường (M2 phụ trách, kiểm chứng trên máy khác)
- [ ] Pin image/service versions trong Docker Compose; lưu phiên bản PostgreSQL/MongoDB thực tế.
- [ ] PostgreSQL chạy được, nhận truy vấn từ backend và CLI.
- [ ] MongoDB chạy được; replica set đã khởi tạo nếu cần test multi-document transaction.
- [ ] Thử transaction nhiều document thực tế trên MongoDB hoặc ghi rõ lý do chưa thể chạy.
- [ ] `compose.yaml` khởi động được từ môi trường sạch; không commit secrets; có `.env.example`.
- [ ] Có schema/collections, data dictionary và giải thích embed/reference.
- [ ] Có fixed-seed data generation và reset scripts; xác nhận số bản ghi.
- [ ] Ít nhất một người khác clone repo và làm theo README trên máy riêng.

## C. Web foundation (M2 chủ trì, M3–M4 phối hợp UI/mock)
- [ ] React/Vite dev server khởi động bằng lệnh đã ghi trong tài liệu.
- [ ] Express backend chạy; `GET /api/health` trả JSON đúng dự kiến.
- [ ] Có endpoint thực sự đọc dữ liệu database và frontend hiển thị được.
- [ ] README nêu version/config; không hard-code đường dẫn chỉ đúng trên một máy.
- [ ] Quy định xử lý lỗi khi DB không chạy hoặc request không hợp lệ.
- [ ] API specification được M3/M4 review và đã quyết định DBMS cho MVP application.

## D. Kế hoạch 5 topic
- [ ] Indexing: kế hoạch E1/E2/E3 và benchmark protocol đã được review (Leader).
- [ ] Storage: M2 cung cấp schema/model, seed và kế hoạch đo storage.
- [ ] Query: M3 có inputs, predicates, join/subquery hoặc tương đương, aggregate và expected results.
- [ ] Transaction: M4 mô tả checkout invariant và các case success/failure/rollback/retry.
- [ ] Concurrency: M5 có kịch bản clients tranh chấp, expected outcomes và reset/run test harness.
- [ ] Mỗi topic thiết kế phần so sánh trên **cả PostgreSQL lẫn MongoDB**.

## E. Đối chiếu assignment (Leader)
- [ ] Domain và ≥10 chức năng hướng tới người dùng (không tính login/logout) đã được nhóm duyệt.
- [ ] Cả 8 loại query/update được gắn với FR/test owner: insert, delete, update, single-condition, composite-condition, join, subquery, aggregate.
- [ ] Application dự kiến chạy ổn định trên ít nhất một DBMS; adapter chạy cả hai DBMS chỉ là mục tiêu mở rộng.
- [ ] Khung report có Introduction, đầy đủ topic, application, Conclusion/self-assessment và References.
- [ ] Có quy định lưu scripts, raw results, ảnh chụp và evidence cho demo/report.
- [ ] Mọi thành viên biết cần trình bày topic của mình; dự kiến rehearsal D27.

## F. Biên bản chốt D8
- Quyết định đã chốt (scope/schema/DBMS):
- Người phụ trách và người phê duyệt:
- Ngày:
- Rủi ro và checklist chưa đạt:
- Kế hoạch Phase 2 và thay đổi phạm vi Issue (nếu có):

**Quy tắc qua gate:** Đến D8 không có nghĩa tự động đánh dấu DONE. Phần chưa đạt phải giữ trạng thái phù hợp, ghi người chịu trách nhiệm, lý do và hành động tiếp theo. Leader ghi biên bản trước khi triển khai Phase 2.

**Nguồn:** `Assignment_HK261_A01.pdf`, §1.2 và §3.
