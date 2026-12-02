# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Nhóm bạn bè / gia đình tại Việt Nam** cùng lên kế hoạch cho một chuyến đi chung: thay thế việc bàn bạc rời rạc qua tin nhắn nhóm, file Excel, và ghi chú cá nhân.
- Các thành viên có mức độ chủ động khác nhau (người điều phối lịch trình, người đề xuất địa điểm, người chỉ vào xem và bình chọn).

## Product Purpose

ViGo giúp các nhóm du lịch biến những ý tưởng rời rạc thành một lịch trình thống nhất theo từng ngày, có bản đồ trực quan và bảng quyết toán chi phí minh bạch cho cả nhóm. Thành công nghĩa là cả nhóm chốt được lịch trình, phân chia chi phí rõ ràng, và không phải chuyển qua lại nhiều ứng dụng khác nhau.

## Positioning

Không gian làm việc cộng tác đa người dùng tập trung vào **3 thành phần gắn kết trên cùng một luồng**:
1. **Lịch trình theo ngày (3-pane Trip Planner)**: Kéo-thả sắp xếp hoạt động theo ngày và khung giờ.
2. **Bình chọn dân chủ & Smart Dropzone**: Thành viên đề xuất địa điểm, thả vào vùng gợi ý, và bỏ phiếu trực tiếp để chốt phương án.
3. **Bản đồ lộ trình & Quyết toán chi phí nhóm**: Hiển thị các điểm ghim trực tiếp trên bản đồ Leaflet và tự động tính chia tiền/cấn trừ nợ giữa các thành viên (`SettlementBoard`).

## Operating Context

- **Môi trường sử dụng**: Trình duyệt web trên máy tính (lên kế hoạch chi tiết trên 3 cột) và điện thoại (xem nhanh lịch trình, bình chọn, nhập chi phí khi đang di chuyển).
- **Ngôn ngữ chính**: Tiếng Việt.
- **Luồng xác thực & chia sẻ**: Đăng nhập/đăng ký (hỗ trợ email OTP, khôi phục mật khẩu, Google OAuth2) và tham gia chuyến đi qua liên kết mời (`/trips/invite/...` / `TripInvitationPage`).

## Capabilities and Constraints

- **Nền tảng & Công nghệ**: Ứng dụng web React + TypeScript + Vite + Tailwind CSS; kéo-thả bằng `@dnd-kit`; bản đồ sử dụng **Leaflet** (+ Goong Maps nếu tích hợp), không dùng Google Maps trừ khi có quyết định thay đổi chính thức.
- **Tính năng cốt lõi đã có trong mã nguồn**:
  - Xác thực người dùng & hồ sơ cá nhân (`auth`, `ProfilePage`).
  - Bảng điều khiển chuyến đi (`DashboardPage`, `WorldPassportMap`, `RecentTripsFeed`, `CommunityGuidesFeed`).
  - Trình lập kế hoạch 3 cột (`TripPlannerPage`: cột ngày, timeline, `SmartDropzone`, `VotingCard`, `InteractiveMapPreview`, `CollaborationRightPanel`).
  - Quản lý tài chính & chia tiền nhóm (`AddExpenseModal`, `SettlementBoard`).
- **Thông tin chưa chốt / cần lưu ý**:
  - Đã có các trang công khai `/terms`, `/privacy`, `/support` và modal xem trước lịch trình mẫu trên landing page; chức năng nhân bản trực tiếp mẫu vào chuyến đi mới sau khi đăng nhập chưa nối tự động qua URL.

## Brand Commitments

- **Tên thương hiệu**: ViGo.
- **Giọng điệu (Voice)**: Thực tế, gần gũi với thói quen du lịch nhóm tại Việt Nam, tránh thuật ngữ kỹ thuật khó hiểu với người dùng phổ thông (như *Canvas 3 Cột*, *Dropzone*, *marker*) khi không có minh họa đi kèm.
- **Tài sản hiện có**: `src/assets/images/vigo-logo.png`, `src/assets/images/vigo-icon.png`, `src/assets/images/auth-journey.svg`, `src/assets/images/cta-banner-bg.png`.

## Evidence on Hand

- **Trạng thái hiện tại**: Sản phẩm đồ án / giai đoạn đầu, **chưa có** số liệu người dùng thực tế ở quy mô lớn hay bài báo chính thức.
- **Ràng buộc trung thực**: Không được bịa đặt hoặc giữ các con số chưa kiểm chứng (như *"8 triệu+ người dùng"*, *"33K+ đánh giá 5 sao"*, logo/trích dẫn *"TechCrunch / TIME / Forbes"*) hay metadata nội bộ (*"Stitch & DESIGN.md • Giai đoạn 2 Trip"*) trên giao diện công khai.

## Product Principles

1. **Một nơi duy nhất cho cả nhóm**: Lịch trình, bình chọn, bản đồ và chi phí phải liên kết với nhau, không tách rời.
2. **Thấy sản phẩm thật thay vì lời hứa**: Mọi điểm chạm giới thiệu ViGo phải minh họa đúng cơ chế lập kế hoạch nhóm và bình chọn thực tế.
3. **Ngôn ngữ của người đi du lịch**: Giao tiếp bằng tiếng Việt tự nhiên, rõ ràng, không rò rỉ thuật ngữ kỹ thuật nội bộ.
4. **Trung thực về quy mô và trạng thái**: Chỉ hiển thị số liệu, nhà cung cấp bản đồ, và liên kết thực sự hoạt động.
