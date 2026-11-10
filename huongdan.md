Hướng dẫn xây dựng website quản lý bán hàng và tồn kho
Đây là đặc tả triển khai đề xuất dùng trực tiếp mô hình dữ liệu demo của nhóm. Sản phẩm cần chạy ổn định trên PostgreSQL; MongoDB tiếp tục phục vụ so sánh thực nghiệm. Chưa có mã nguồn ứng dụng được kiểm tra trong phạm vi tài liệu này.
1 Phạm vi sản phẩm
Xây dựng website nội bộ cho nhân viên bán hàng và quản lý kho. Luồng chính là tìm sản phẩm → chọn khách hàng → lập đơn → thanh toán hoàn tất và trừ kho; luồng kho là nhập hàng hoặc điều chỉnh tồn; quản lý xem doanh thu và mặt hàng cần bổ sung. Đăng nhập có thể bổ sung nhưng không tính vào 10 chức năng bắt buộc của nhóm năm người.
2 Kiến trúc triển khai
Đề xuất React với Vite cho frontend, Python FastAPI với psycopg cho API, PostgreSQL cho dữ liệu. Đây là lựa chọn triển khai, không phải yêu cầu công nghệ của đề. Nếu nhóm đã có framework khác thì giữ framework đó và áp dụng cùng hợp đồng API, schema, quy tắc transaction. Giao diện không kết nối trực tiếp DB.
Tách backend thành routes, services, repositories và cấu hình. Transaction đặt ở service để toàn bộ nghiệp vụ dùng cùng connection. Dùng connection pool, truy vấn có tham số, biến môi trường cho thông tin kết nối. README ghi phiên bản thực tế và lệnh chạy sau khi nhóm chốt dependencies.
3 Tái sử dụng dữ liệu
Dùng sáu bảng categories, customers, products, orders, order_items, stock_movements. Dataset gốc có 20 danh mục, 1.000 sản phẩm, 5.000 khách, 50.000 đơn, 150.000 chi tiết và 30.000 biến động kho. Tham chiếu schema.sql và manifest.json trong thư mục 00_DU_LIEU của ZIP.
Tạo database ứng dụng riêng, ví dụ dbms_sales_app, rồi nhập bản sao dataset gốc. schema.sql có DROP TABLE nên chỉ chạy trên database mới dành riêng cho ứng dụng. Không chạy lại file này trên database đang chứa dữ liệu ứng dụng cần giữ. Các bảng btl_lab và bản ghi ID dành cho test không thuộc nghiệp vụ website.
Kiểm đếm sau import; đối chiếu tổng tiền và trạng thái theo manifest. Tồn kho hiện tại trong products là trạng thái ban đầu được nhập, không tự tính lại bằng toàn bộ đơn lịch sử. stock_movements gốc chỉ có RECEIPT, ADJUST_IN, ADJUST_OUT; không suy diễn đây là sổ đầy đủ mọi lần bán hàng.
4 Danh sách chức năng cần làm
Mã	Chức năng nghiệp vụ	Màn hình và tiêu chí hoàn tất
FR01	Tra cứu sản phẩm	Tìm SKU/tên, xem giá, danh mục, tồn; phân trang
FR02	Lọc sản phẩm kết hợp	Danh mục, khoảng giá và còn hàng hoạt động cùng nhau
FR03	Thêm sản phẩm	SKU duy nhất, giá dương, danh mục hợp lệ
FR04	Sửa thông tin sản phẩm	Sửa tên/giá/danh mục; tồn thay đổi qua chức năng kho
FR05	Xóa sản phẩm chưa phát sinh giao dịch	Xóa được sản phẩm mới; sản phẩm có tham chiếu báo lý do
FR06	Quản lý hồ sơ khách hàng	Tạo/sửa khách, email duy nhất, tra lịch sử mua
FR07	Lập đơn bán nhiều mặt hàng	Tính tiền ở server, tạo đơn và chi tiết, trừ kho nguyên tử
FR08	Tra cứu đơn và chi tiết	Lọc trạng thái/thời gian/khách, xem khách và sản phẩm liên quan
FR09	Nhập hàng	Tăng tồn và tạo RECEIPT trong một transaction
FR10	Điều chỉnh tồn	ADJUST_IN hoặc ADJUST_OUT, ghi trước/sau, chặn âm kho
FR11	Xem lịch sử biến động kho	Lọc sản phẩm/thời gian/loại và mã tham chiếu
FR12	Báo cáo doanh thu và khách hàng	Doanh thu COMPLETED theo ngày; khách có tổng mua vượt mức chọn

Mỗi FR cần một ca kiểm thử và một minh chứng chạy được. Các thao tác đăng nhập, đăng xuất, phân trang và nút bấm không được cộng thêm như chức năng nghiệp vụ riêng.
5 Bổ sung kỹ thuật vào schema
Các khóa số nguyên trong schema gốc chưa có cơ chế tự tăng. Tạo migration bổ sung sequence/default cho customers, products, orders, order_items, stock_movements. Khởi tạo giá trị tiếp theo lớn hơn MAX(id) của từng bảng sau import. Không dùng MAX(id)+1 trong request vì hai request có thể sinh trùng ID. Giữ các ID gốc để dữ liệu vẫn đối chiếu được.
Giữ nguyên tiền dạng BIGINT VND và timestamp có múi giờ. Server kiểm tra payload, không nhận đơn giá hay tổng tiền do trình duyệt quyết định. Thêm index phục vụ ứng dụng sau khi nhập dữ liệu: orders(customer_id, ordered_at), orders(status, ordered_at), order_items(order_id), order_items(product_id), products(category_id, price_vnd), stock_movements(product_id, occurred_at). Đo lại plan trước khi kết luận tác dụng. Index ứng dụng tách khỏi trạng thái trước/sau index của bộ test.
6 Hợp đồng API đề xuất
API	Nội dung
GET /api/products	q, category_id, min_price, max_price, in_stock, page, page_size
POST /api/products	Tạo sản phẩm; trả ID mới
PATCH /api/products/{id}	Sửa thông tin, không cho sửa tồn trực tiếp
DELETE /api/products/{id}	Chỉ xóa khi không có tham chiếu
GET hoặc POST /api/customers	Tìm và tạo khách
PATCH /api/customers/{id}	Cập nhật hồ sơ khách
GET /api/customers/{id}/orders	Lịch sử đơn của khách
POST /api/orders	customer_id và items gồm product_id, quantity
GET /api/orders	Lọc trạng thái, ngày, khách và phân trang
GET /api/orders/{id}	Đơn cùng chi tiết khách/sản phẩm
POST /api/stock/receipts	Nhập kho cùng reference_code duy nhất
POST /api/stock/adjustments	Điều chỉnh tăng/giảm cùng reference_code
GET /api/stock/movements	Lịch sử biến động kho
GET /api/reports/revenue	Doanh thu theo thời gian, chỉ COMPLETED
GET /api/reports/high-value-customers	Khách vượt ngưỡng tổng tiền

Trả 201 khi tạo, 404 khi không tồn tại, 409 khi xung đột SKU/email/mã tham chiếu hoặc thiếu tồn, 422 khi dữ liệu vào sai. Lỗi trả thông điệp dễ hiểu và mã lỗi ổn định; không lộ câu SQL hoặc mật khẩu. Phân trang có thứ tự ổn định kèm ID, giới hạn page_size tối đa.
7 Luồng tạo đơn an toàn
1. Kiểm tra khách tồn tại, danh sách mặt hàng không rỗng, số lượng nguyên dương; gộp sản phẩm bị lặp trong payload.
2. Mở một transaction và lấy cùng connection cho mọi thao tác.
3. Đọc, khóa sản phẩm theo product_id tăng dần bằng SELECT FOR UPDATE; kiểm tra đủ toàn bộ sản phẩm. Cách khóa theo thứ tự thống nhất giảm nguy cơ deadlock.
4. Lấy giá từ DB, tính tổng dòng và tổng đơn tại server.
5. Trừ kho bằng UPDATE products SET stock_qty=stock_qty-quantity WHERE product_id=... AND stock_qty>=quantity RETURNING product_id. Kiểm tra số dòng trả về; nếu không đủ hàng thì rollback toàn bộ.
6. Thêm orders trạng thái COMPLETED và order_items với đơn giá tại thời điểm bán, tổng dòng chính xác. Dùng ID do sequence cấp.
7. Commit khi toàn bộ bước thành công; mọi lỗi đều rollback. Chỉ trả thông báo thành công sau commit.
Frontend khóa nút gửi trong lúc chờ. Để chống tạo đơn trùng khi retry HTTP, nên bổ sung idempotency key duy nhất bằng migration và trả lại đơn đã tạo cho cùng key. Không retry mù thao tác tạo đơn sau mất kết nối. Nếu xử lý 40P01, retry toàn transaction có giới hạn và giữ cơ chế chống trùng.
Không dùng mẫu đọc tồn về trình duyệt rồi ghi literal mới; CC07 đã chứng minh mẫu đó cho lost update. Các câu SQL phải bind tham số bằng driver, không nối chuỗi từ người dùng.
8 Nhập kho và điều chỉnh kho
Mở transaction, khóa product, lưu stock_before, tính stock_after và kiểm tra không âm. Cập nhật products và thêm stock_movements trong cùng transaction. quantity luôn dương; movement_type quyết định tăng hay giảm. reference_code là mã duy nhất do server tạo hoặc kiểm tra; nếu trùng thì toàn bộ giao dịch rollback.
Giữ đúng ba loại RECEIPT, ADJUST_IN, ADJUST_OUT của schema. Nếu muốn bổ sung SALE/RETURN phải có migration sửa CHECK, quy tắc tính và API tương ứng; không đưa loại mới vào code khi schema chưa hỗ trợ. Ở phạm vi tối thiểu, đơn bán có lịch sử ở orders/order_items; stock_movements ghi nghiệp vụ kho theo ba loại hiện có.
9 Chính sách trạng thái đơn
Để hoàn thành bản tối thiểu, POST /orders tạo đơn hoàn tất ngay và trừ kho đúng một lần. Đơn PENDING/CANCELLED từ dataset cũ vẫn được tra cứu. Không cung cấp đổi trạng thái tùy ý cho các đơn lịch sử vì chưa biết chúng đã trừ kho hay chưa.
Nếu làm thêm chuyển trạng thái, phải định nghĩa PENDING có giữ/trừ kho không, thời điểm hoàn tiền/hoàn kho, và chống lặp chuyển trạng thái. Kiểm thử riêng các luồng đó trước khi đưa vào báo cáo là đã hoàn thành.
10 Ma trận tám kiểu truy vấn của đề
Kiểu bắt buộc	Chức năng chứng minh	Cách thực hiện
Insert	FR03, FR06, FR07, FR09	INSERT có ràng buộc và kiểm tra đầu vào
Delete	FR05	DELETE sản phẩm mới chưa có tham chiếu
Update	FR04, FR10	Sửa thông tin và cập nhật kho nguyên tử
Một điều kiện	FR01	WHERE sku bằng giá trị nhập
Điều kiện kết hợp	FR02	category_id, khoảng giá, stock_qty>0
Join	FR08	orders JOIN customers JOIN order_items JOIN products
Subquery	FR12	Khách có customer_id IN truy vấn GROUP BY orders HAVING SUM(total_vnd)>ngưỡng
Aggregate	FR12	SUM(total_vnd), COUNT, GROUP BY ngày của đơn COMPLETED

Truy vấn con phải thực sự xuất hiện trong SQL backend; không thay bằng lọc toàn bộ dữ liệu trong frontend. Khi JOIN chi tiết, không cộng lại orders.total_vnd theo từng dòng sản phẩm vì sẽ nhân doanh thu. Tổng hợp trên orders trước hoặc tính từ line_total_vnd với điều kiện trạng thái phù hợp.
11 Thiết kế giao diện
Thanh điều hướng gồm Tổng quan, Sản phẩm, Khách hàng, Đơn hàng, Kho và Báo cáo. Danh sách có bộ lọc, trạng thái tải, dữ liệu rỗng, lỗi và phân trang. Form hiển thị lỗi tại trường; xác nhận trước khi xóa. Màn lập đơn hiển thị tồn tham khảo nhưng server kiểm tra lại lúc gửi. VND được định dạng dễ đọc; thời gian hiển thị theo Asia/Ho_Chi_Minh và lưu UTC.
Không cần giỏ hàng thương mại điện tử công khai, thanh toán trực tuyến hoặc giao vận để đáp ứng phạm vi website nội bộ. Tập trung làm đủ chức năng đã cam kết và kiểm chứng được.
12 Kế hoạch kiểm thử và nghiệm thu
•	Dataset: đúng sáu bảng và số lượng bản ghi ban đầu; không lẫn ID/bảng LAB.
•	CRUD: tạo sản phẩm mới, sửa giá, tìm SKU, xóa thành công khi chưa được tham chiếu; sản phẩm lịch sử không bị xóa.
•	Tạo đơn: tồn giảm đúng, đơn/chi tiết đúng tổng, giá lấy từ server; thiếu một mặt hàng thì không lưu bất kỳ phần nào của đơn.
•	Đồng thời: hai request cùng mua khi tồn chỉ đủ một request; chỉ một đơn thành công và tồn không âm. Mọi transaction dùng connection riêng khi kiểm thử đồng thời.
•	Kho: số trước/sau và movement_type đúng; reference_code trùng không làm tăng tồn lần hai.
•	Truy vấn: đủ tám kiểu trong ma trận; kiểm tra doanh thu không bị nhân do JOIN, khoảng ngày có biên rõ ràng.
•	Giao diện: lỗi API hiển thị rõ, tải lại vẫn thấy dữ liệu, phân trang ổn định.
•	Cài đặt: một máy khác chạy được theo README, không phụ thuộc đường dẫn tuyệt đối trên máy Bách.
Kịch bản demo khoảng 8–10 phút: giới thiệu dataset; tìm/lọc sản phẩm; tạo khách; thêm/sửa/xóa sản phẩm thử; nhập/điều chỉnh kho; lập đơn; xem chi tiết JOIN; chạy báo cáo có subquery/aggregate; minh họa thiếu kho và hai người cùng mua. Dọn dữ liệu demo bằng mã định danh riêng sau khi quay/chụp, không reset toàn bộ dữ liệu lịch sử.
13 Quy trình frontend từ đầu đến cuối
Bước 1 Chuẩn bị và chốt dữ liệu trao đổi
Cài Node.js bản LTS, tạo dự án React bằng Vite, cài dependencies và chạy trang mặc định. Tạo .env.example với VITE_API_BASE_URL. Chốt với backend tên trường, kiểu ID, tiền VND, định dạng thời gian, cấu trúc phân trang và lỗi của các API ở mục 6. Đầu ra là frontend chạy được và tài liệu hợp đồng API thống nhất.
Bước 2 Tổ chức dự án và bộ khung giao diện
Tạo src/pages, components, services, hooks và utils. Thiết lập router cho Tổng quan, Sản phẩm, Khách hàng, Đơn hàng, Kho, Báo cáo. Làm thanh điều hướng, bảng dữ liệu, form, hộp xác nhận và thông báo dùng chung. Kiểm tra các trang mở đúng bằng URL và tải lại không mất trang.
Bước 3 Xây lớp gọi API
Tạo một API client đọc base URL từ môi trường, xử lý JSON, timeout và thông điệp lỗi. Tách productService, customerService, orderService, stockService, reportService. Mỗi request có trạng thái đang tải, thành công, lỗi và dữ liệu rỗng. Có thể dùng dữ liệu giả để dựng giao diện ban đầu nhưng phải chuyển sang API thật trước nghiệm thu.
Bước 4 Hoàn thành sản phẩm và khách hàng
Làm FR01–FR06 theo thứ tự danh sách → bộ lọc → form thêm → form sửa → xóa có xác nhận → lịch sử khách hàng. Dùng tên trường đúng schema; giữ bộ lọc khi đổi trang, về trang đầu khi đổi điều kiện. Hiển thị lỗi SKU/email trùng và lỗi xóa dữ liệu có tham chiếu. Thử ít nhất một bản ghi tạo mới từ đầu đến cuối.
Bước 5 Hoàn thành luồng lập đơn
Làm ô chọn khách, tìm sản phẩm, danh sách mặt hàng, số lượng và tổng tiền tham khảo. Gộp sản phẩm trùng, chặn số lượng sai, khóa nút khi đang gửi. Chỉ gửi customer_id, product_id và quantity theo API; hiển thị lại đơn giá và tổng tiền do server trả về. Khi thiếu hàng, giữ nội dung để người dùng sửa; khi thành công mở chi tiết đơn và tải lại tồn. Nếu backend dùng idempotency key, giữ cùng key cho lần gửi lại của cùng một yêu cầu.
Bước 6 Hoàn thành kho và báo cáo
Làm form nhập, điều chỉnh tăng/giảm, lịch sử biến động và báo cáo doanh thu. Chọn khoảng ngày có thông báo rõ về múi giờ và biên ngày. Định dạng VND, hiển thị đơn vị, trạng thái và lỗi dễ hiểu. Kiểm tra bộ lọc kết hợp thật sự được gửi xuống API.
Bước 7 Tích hợp và xử lý tình huống lỗi
Kết nối tất cả màn hình với backend thật. Kiểm tra 404, 409, 422, mất mạng và bấm gửi liên tiếp. Không tự đánh dấu thành công trước phản hồi commit. Hai cửa sổ trình duyệt cùng mua một sản phẩm phải hiển thị đúng phản hồi thiếu kho và số liệu sau tải lại.
Bước 8 Kiểm tra bản build và bàn giao
Chạy lint nếu có, tạo production build và mở bản build thử bằng preview. Đi lại đủ FR01–FR12 trên dữ liệu thật, chụp màn hình từng chức năng và ghi ca kiểm thử. README ghi cài dependencies, biến môi trường, lệnh chạy dev/build/preview và cách cấu hình đường dẫn API. Bàn giao mã nguồn cùng lockfile, .env.example và ảnh; loại node_modules, mật khẩu và cấu hình cá nhân khỏi gói nộp.
14 Quy trình backend từ đầu đến cuối
Bước 1 Tạo môi trường và cấu trúc dịch vụ
Cài Python, tạo môi trường ảo, cài FastAPI, Uvicorn và psycopg kèm pool theo phiên bản nhóm chốt. Tạo app/main.py, routes, schemas, services, repositories và migrations. Tạo .env.example với thông tin kết nối mẫu. Làm health endpoint, cấu hình CORS theo URL frontend và xác nhận API khởi động được.
Bước 2 Chuẩn bị database ứng dụng
Tạo dbms_sales_app riêng, nhập schema và dataset gốc theo mục 3. Kiểm đếm sáu bảng và so sánh manifest trước khi phát triển. Áp dụng migration sequence/default để tạo ID an toàn, khởi tạo sequence theo dữ liệu đã nhập. Tạo index ứng dụng và lưu migration có thứ tự để tái lập trên máy khác.
Bước 3 Chuẩn hóa truy cập dữ liệu và hợp đồng API
Thiết lập pool, đọc cấu hình từ môi trường, đóng hoặc trả connection sau request. Viết schema kiểm tra dữ liệu vào và cấu trúc response. Chốt cách phân trang, sắp xếp, timezone và mã lỗi. Tất cả giá trị truy vấn dùng bind parameter; trường sắp xếp động chỉ chọn trong danh sách cho phép. Tạo tài liệu API để frontend gọi thử.
Bước 4 Viết API sản phẩm và khách hàng
Làm danh sách/lọc/phân trang trước, sau đó tạo/sửa/xóa và lịch sử khách. Kiểm tra khóa ngoại, giá dương, email/SKU duy nhất và chính sách xóa. Bắt lỗi ràng buộc thành thông báo nghiệp vụ. Xác nhận các request đồng thời không tạo ID trùng và database không còn transaction mở sau lỗi.
Bước 5 Viết dịch vụ tạo đơn
Triển khai toàn bộ quy trình mục 7 trong một transaction trên cùng connection. Chuẩn hóa sản phẩm trùng, khóa theo ID, lấy giá ở server, trừ kho có điều kiện, tạo đơn và chi tiết rồi commit. Bổ sung chống trùng yêu cầu nếu hỗ trợ retry. Kiểm tra lỗi ở giữa thao tác phải rollback cả đơn, chi tiết và tồn.
Bước 6 Viết dịch vụ kho
Triển khai nhập và điều chỉnh trong transaction theo mục 8. Lấy tồn trước bằng khóa hàng, tính tồn sau, cập nhật product và ghi movement. Kiểm tra mã tham chiếu duy nhất, tồn không âm và phép tính đúng CHECK. Thêm API lịch sử có lọc và phân trang; không cho frontend sửa stock_qty qua API sửa sản phẩm.
Bước 7 Viết truy vấn đơn và báo cáo
Làm API chi tiết bằng JOIN; báo cáo khách mua vượt ngưỡng bằng subquery; doanh thu bằng aggregate. Chỉ tính COMPLETED và tránh nhân tổng tiền khi JOIN nhiều chi tiết. Đối chiếu kết quả SQL với API trên cùng điều kiện. Hoàn thành ma trận tám kiểu truy vấn ở mục 10 và lưu câu truy vấn tiêu biểu cho báo cáo.
Bước 8 Kiểm thử nghiệp vụ và đồng thời
Chạy kiểm thử API cho đầu vào sai, dữ liệu không tồn tại, trùng SKU/email/reference_code, thiếu hàng và rollback giữa chừng. Dùng connection riêng cho hai request tranh cùng tồn, xác nhận không bán vượt kho. Kiểm tra retry không tạo hai đơn, connection được trả về pool và lỗi không lộ thông tin nhạy cảm. Dùng database thử riêng để có thể dọn dữ liệu theo mã thử.
Bước 9 Tích hợp và đo truy vấn
Cho frontend gọi từng API, đối chiếu payload và lỗi. Kiểm tra CORS, ngày giờ, giá tiền, phân trang và các lần gửi lại. Xem EXPLAIN ANALYZE cho truy vấn chính trên bản sao dataset 50.000 đơn; chỉ điều chỉnh index dựa trên plan và thời gian đã đo. Ghi rõ số liệu này là kiểm thử ứng dụng nếu cấu hình khác bộ demo DBMS.
Bước 10 Chạy thử từ máy mới và đóng gói
Tạo dependencies được cố định phiên bản và README gồm tạo database, import, migration, cấu hình, chạy server và thử API. Thử cài từ đầu trong môi trường sạch, chạy đủ chức năng và kịch bản mục 12. Bàn giao mã nguồn, migrations, .env.example, tài liệu API và log kiểm thử; không đưa môi trường ảo hoặc bí mật vào ZIP. Chốt phiên bản frontend/backend cùng nhau trước khi chụp ảnh báo cáo.
15 Thứ tự tích hợp chung
Chốt API và dữ liệu → database và bộ khung FE/BE → sản phẩm/khách hàng → tạo đơn → kho → truy vấn/báo cáo → kiểm thử đồng thời → build và cài mới → chụp ảnh, viết README và đóng gói. Mỗi chặng chỉ coi hoàn tất khi giao diện gọi API thật và dữ liệu đã được kiểm tra trong database.
Nguồn: đề Assignment_HK261_A01.pdf; biên bản họp nhóm; schema.sql và manifest.json trong DBMS_BTL_29_TEST.zip; minh chứng CC04–CC07 và CSV kết quả nhóm. Stack/API/chính sách trạng thái ở đây là đề xuất để triển khai dựa trên các nguồn đó.
