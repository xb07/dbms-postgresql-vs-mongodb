# Đề cương báo cáo kỹ thuật — BẢN NHÁP (Issue #1)

**Môn học:** Database Management Systems — Học kỳ 261.
**Đề tài:** PostgreSQL vs MongoDB trong ứng dụng web quản lý đơn hàng và tồn kho E-commerce (domain dự kiến).

**Định hướng cấu trúc:** 7 chương lớn được đánh số; phần Phụ lục đặt sau References. Theo rubric, mức cao nhất của cấu trúc báo cáo yêu cầu có Introduction, Conclusion kèm self-assessment và References. Phân công dưới đây là đề xuất, **không bảo đảm một mức điểm cụ thể**.

## 1. Introduction — Giới thiệu (Leader)
- Bối cảnh/domain, vấn đề và động lực chọn đề tài.
- Mục tiêu, phạm vi, 5 topic DBMS cần so sánh.
- Câu hỏi nghiên cứu và cách tổ chức báo cáo.
- Giải thích thế nào là DBMS "phù hợp hơn" **trong context ứng dụng đã chọn**.

## 2. Application Requirements & Data Design — Yêu cầu và thiết kế dữ liệu (M2 cung cấp, Leader biên tập)
- User stories; tối thiểu 10 chức năng không tính login/logout; 8 loại query/update bắt buộc và ma trận đối chiếu.
- PostgreSQL ERD/schema/constraints; MongoDB document model, embedding và references.
- Data dictionary, cách generate/seed dataset, bản ghi mẫu và quyết định kiến trúc.

## 3. Experimental Methodology — Phương pháp và các thực nghiệm (Leader điều phối, từng người cung cấp)
- Môi trường chung: Docker/DB versions và reference benchmark machine.
- Công bằng thực nghiệm: query semantics, index definitions, dataset size/selectivity và quy trình đo thời gian.
- Kiểm tra correctness, reproducibility và giới hạn của nghiên cứu.
- **3.1 Storage & Management** (M2).
- **3.2 Indexing** (Leader).
- **3.3 Query Processing** (M3).
- **3.4 Transaction** (M4).
- **3.5 Concurrency Control** (M5).

**Mẫu áp dụng cho mỗi topic:** Mục tiêu → Lý thuyết & tài liệu nguồn (trích dẫn) → Triển khai trên cả hai DBMS → Thiết kế experiment → Kết quả đo → Phân tích → Liên hệ application → Giới hạn.

## 4. Web Application Design & Implementation — Thiết kế và xây dựng ứng dụng (M2–M5 cung cấp, Leader biên tập)
- Architecture diagram: React/Vite ↔ Express ↔ database adapter.
- Data access, API contract và lý do chọn DBMS chạy ứng dụng MVP.
- Các chức năng đã hiện thực và ảnh minh chứng.
- Input validation, xử lý lỗi, setup, hướng dẫn demo và phương pháp test.

## 5. Results, Comparative Discussion & DBMS Recommendation — Kết quả và kết luận lựa chọn DBMS (Leader)
- Bảng so sánh tổng hợp 5 topic, có liên kết về raw results, biểu đồ, query và plans.
- Trade-off về performance, consistency, data model suitability và development cost.
- Khuyến nghị **theo workload ứng dụng đang xét**, không tuyên bố DBMS thắng toàn diện.
- Độ tin cậy, giới hạn, phần bonus (nếu có) được tách khỏi nội dung bắt buộc.

## 6. Conclusion & Self-assessment — Kết luận và tự đánh giá (Leader, nhận phản hồi từ các thành viên)
- Những phát hiện chính và mức hoàn thành mục tiêu/yêu cầu.
- Điểm yếu, phân biệt nhận định đã đo với nhận định chưa kiểm chứng, định hướng mở rộng.
- Mức đóng góp từng người, bài học kinh nghiệm và rà soát tính trung thực.

## 7. References — Tài liệu tham khảo (mọi người đóng góp, Leader chuẩn hóa)
- Tài liệu DBMS chính thức và nguồn học thuật phù hợp khi cần.
- Trích dẫn cho thông tin lý thuyết, thuật toán, tài liệu tham khảo và hình/code sử dụng lại.
- Thống nhất một citation style (chọn IEEE hoặc APA trong kickoff).

## Phụ lục (không tính là chương lớn riêng)
- A. Meeting minutes và bảng đóng góp thành viên.
- B. Ma trận query/update, DDL, dữ liệu mẫu, API specification.
- C. Experiment scripts, raw results, cấu hình môi trường và explain plans.
- D. README/setup và ma trận nghiệm thu toàn bộ functional requirements.
- E. Kịch bản demo, slide/ảnh minh chứng nếu cần.

## Mốc bàn giao và trách nhiệm

| Sản phẩm | Phụ trách | Deadline |
|---|---|---|
| Khung report, quy định trình bày và citation | Leader | D5 |
| Bản thô từng topic kèm nguồn, ảnh, raw results | Người phụ trách topic | D22–D23 |
| Nội dung kiến trúc ứng dụng và evidence | M2–M5 | Trước D25 |
| Phân tích tổng hợp và self-assessment | Leader | D24–D26 |
| Proofread toàn bộ, rà soát references | Cả nhóm; Leader chốt | D26–D28 |

**Nguồn yêu cầu môn học:** `Assignment_HK261_A01.pdf`, trang 1–4, đặc biệt §2 Outcome, §3 Assessment và §4 Bonus.
