# Tiêu chí kiểm thử đã chốt ngày13/12/2026

Người dùng giao quyền tự xác nhận logic hợp lý và yêu cầu kiểm thử lại. [decisions.json](cases/decisions.json) là nguồn tiêu chí hiệu lực cho52 mục trước đây cần xác nhận và một mục liên quan ITIN-004. Đây là quyết định cho đợt kiểm thử, chưa phải sửa hành vi sản phẩm hoặc sửa SRS ban đầu.

Mỗi quy tắc có nội dung đầy đủ trong Excel ở sheet **Quyết định kiểm thử**. Sheet **Cần xác nhận** được điền quyết định và ngày chốt. Các cột A–K của296 case giữ nguyên văn bản gốc để truy vết; comment ở kỳ vọng trỏ đến tiêu chí hiệu lực. Không điều chỉnh quy tắc chỉ để làm code hiện tại Pass.

Các điểm chính:

- Mật khẩu mới từ8 ký tự, tối đa72 byte UTF-8, không trim. Đăng ký cần xác minh email thật.
- MEMBER không sửa thông tin chung của chuyến; VIEWER chỉ đọc. Organizer cuối cùng không rời chuyến đang hoạt động. Quy tắc nhiều Organizer được thử riêng; API hiện có thể chưa hỗ trợ.
- Hoạt động cố định không chồng giờ; flexible là ngoại lệ rõ ràng. Hoạt động qua đêm hợp lệ nếu kết thúc trong chuyến.
- Bình luận tối đa2.000 ký tự. Mỗi người một lựa chọn bình chọn, được đổi hoặc hủy; không thêm lựa chọn trùng cùng địa điểm.
- Tiền là số nguyên VND. Chi phí tối thiểu1đ, tối đa1.000.000.000.000đ/khoản; ngân sách mẫu cho phép0. Tỷ lệ phải tổng100%. Không rời khi còn nợ; thanh toán phải đối soát số nợ hiện tại.
- Gợi ý mặc định60% khoảng cách và40% phù hợp bữa ăn. Giá phải có đơn vị VND; priceLevel không thể thay tiền. Giờ mở dạng[giờ mở, giờ đóng), có xử lý qua đêm và dữ liệu thiếu.
- PNG/JPEG/WebP tối đa10MiB, gồm đúng ngưỡng. VIEWER không upload/xóa ảnh. Chính sách URL ảnh ký sẵn5 phút giữ theo xác nhận trước của người dùng.
- Khóa tài khoản phải chặn cả phiên cũ và refresh. Mở khóa yêu cầu đăng nhập lại. Báo cáo có trạng thái, ghi chú và audit, không tự khóa/xóa đối tượng.
- Kiểm tra tải15 thành viên/15SSE: không thiếu/trùng event, p95≤2giây và max≤5giây trên môi trường local.

## Thay đổi tiêu chí liên quan ITIN-004

Quan sát cũ:10:00–09:00 ngày đầu được lưu với endDayOffset=1. Sau khi chốt cho phép qua đêm, quan sát này phù hợp chính sách. Case004 được thực thi trên **ngày cuối**, để thời điểm kết thúc thực sự vượt khoảng chuyến. Case006 kiểm tra cả qua đêm hợp lệ ở ngày đầu và bị từ chối ở ngày cuối. Kết quả mới chỉ thay kết luận theo tiêu chí hiệu lực, không khẳng định đã sửa mã ứng dụng.

## Dữ liệu và giới hạn chứng minh

Các thay đổi dùng chuyến/mẫu E2E mới. Chuyến chung, quyền và dữ liệu ba tài khoản được đối chiếu trước/sau và giữ nguyên. USER fixture đã xác minh chỉ dùng chuẩn bị test mật khẩu/khóa/tải; không được tính là đăng ký hoặc giao email thành công. Tài khoản được tạo với roleUSER, đăng nhập API thật; không giả JWT hoặc cấp roleADMIN.

Quán đối chứng dùng destinationKey riêng gắn receipt chuyến E2E, không trộn vào bộ gợi ý Đà Lạt hiện có. Giờ mở được seed rõ; giá VND đối chứng lưu dưới trường QA riêng để thể hiện dữ liệu kỳ vọng, không giả là trường giá mà API sản phẩm đã hỗ trợ. Nếu hợp đồng API chưa có giá VND/bộ lọc/trọng số thì ghi khoảng thiếu tính năng, không đánh Pass từ tham số bị bỏ qua.

Test phải phân biệt lỗi công cụ với lỗi sản phẩm: HTTP410 là phản hồi đúng cho lời mời hết hạn; thêm lựa chọn vào poll hiện có có thể trả200; thao tác kéo thả phải kích hoạt đúng PointerSensor. Các chỉnh sửa harness được chạy lại trước khi chốt Excel.

Các mục còn Blocked sau khi chốt quy tắc ghi điều kiện thiếu cụ thể (hộp thư, môi trường migration, màn hình Admin hoặc nhà cung cấp), không còn dùng lý do chung “chưa chốt tiêu chí”.
