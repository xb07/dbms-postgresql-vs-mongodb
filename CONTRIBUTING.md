# Quy trình đóng góp — DBMS PostgreSQL vs MongoDB

## Kế hoạch 28 ngày
- Phase 1: D1–D8, thiết kế và nền tảng (#1–#5).
- Phase 2: D9–D21, triển khai và tích hợp (#6–#10).
- Phase 3: D22–D28, kiểm chứng, report và QA (#11–#15).
- Deadline là kết thúc ngày dự án ghi trong Issue. D1 chờ chốt ngày lịch; không tự suy ra từ ngày tạo repo.

## Phân công
| Vai trò | Phụ trách |
|---|---|
| Lead | Indexing, report, QA |
| Member 2 | Storage, schema, web foundation |
| Member 3 | Query, analytics |
| Member 4 | Transaction, checkout |
| Member 5 | Concurrency, testing |

GitHub assignees và collaborators chỉ thiết lập sau khi chủ repo cung cấp usernames.

## Branch và pull request
1. Không push trực tiếp lên main. Tạo branch feature/<issue>-<topic>, fix/<issue>-<topic> hoặc docs/<topic>.
2. Mỗi PR liên kết Issue bằng Refs #N; chỉ dùng Closes #N khi toàn bộ acceptance criteria đã đạt.
3. PR ghi deliverable, thay đổi, cách chạy, kết quả test và bằng chứng. Không commit secrets hoặc dữ liệu cá nhân.
4. Người khác review; tác giả không tự duyệt PR. Lead kiểm tra chất lượng và acceptance criteria. Với PR của Lead, một thành viên khác review.
5. Sửa hết nhận xét, chạy lại test phù hợp, rồi merge PR.

## Board
- TODO: chưa bắt đầu hoặc đang chờ dependencies.
- DOING: đang thực hiện; ưu tiên một việc chính cho mỗi thành viên.
- REVIEW: PR và bằng chứng sẵn sàng cho peer review/Lead QA.
- DONE: deliverable và acceptance criteria đạt; PR đã merge nếu có thay đổi code/docs.

## Benchmark và báo cáo
Cùng workload và dataset nghiệp vụ trên hai DB. Ghi phiên bản, cấu hình, seed, mức tải, warm-up, số lần lặp, raw results và execution plans. Không kết luận DB tốt hơn chỉ từ một phép đo; ghi phạm vi và giới hạn.

## Bug
Issue bug ghi bước tái lập, expected/actual, môi trường, log đã loại secrets, mức ảnh hưởng và test kiểm chứng sau sửa.

## Giới hạn cưỡng chế main
GitHub Settings hiện cảnh báo branch protection không được thực thi trên private repository này với cấu hình tài khoản hiện tại. Quy tắc PR ở trên là quy trình nhóm cần tuân thủ, không phải bằng chứng GitHub đã chặn direct push. Khi quyền hỗ trợ, áp dụng main protection: require PR, ít nhất 1 approval, resolve conversations, không bypass, không force push/deletion. Chỉ thêm required checks khi đã có CI checks thực tế.
