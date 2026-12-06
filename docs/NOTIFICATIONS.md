# Thông báo người dùng

Nhánh: `feature/user-notifications`. Đối chiếu backend `develop` ngày 06/12/2026.

## Giao diện và phạm vi

- Chuông thông báo trên header ứng dụng (`/home`, `/profile`, `/notifications`) và header chuyến đi.
- Hộp thư `/notifications`, yêu cầu đăng nhập, hiển thị 20 thông báo mỗi trang theo thứ tự backend.
- Số chưa đọc toàn bộ tài khoản, đánh dấu từng thông báo, đọc tất cả và mở chuyến đi liên quan.
- Phân biệt đang tải, hộp thư rỗng, lỗi mạng, lỗi quyền và API chưa có. Không dùng dữ liệu mẫu làm fallback.

Module này làm thông báo của user. Timeline Activity Log, gửi báo cáo và các trang admin là các chức năng riêng; không có route giả cho những phần chưa tích hợp đó.

## Luồng và file

Các đường dẫn tính từ `src/`:

| File | Trách nhiệm |
| --- | --- |
| `layouts/AppHeaderLayout.tsx` | Gắn chuông vào các trang ứng dụng. |
| `features/trip-planner/components/TripPlannerHeader.tsx` | Gắn chuông vào planner; bố trí header thành nhiều hàng trên màn hình nhỏ. |
| `app/routes.tsx` | Đăng ký route bảo vệ `/notifications` ở cả hai cấu hình router hiện có; tải trang khi cần. |
| `features/notifications/pages/NotificationsPage.tsx` | Giữ trang phân trang, trở về trang đầu khi đổi tài khoản. |
| `features/notifications/components/NotificationBell.tsx` | Dùng số chưa đọc từ API, badge tối đa `99+`, dẫn tới hộp thư. |
| `features/notifications/components/NotificationInbox.tsx` | Danh sách, phân trang, tải lại và thao tác đọc. |
| `features/notifications/components/NotificationRow.tsx` | Nhãn loại, nội dung, thời gian, trạng thái và liên kết chuyến đi. |
| `features/notifications/hooks/useNotifications.ts` | Query, mutation, phân tách cache theo tài khoản và đồng bộ sau thao tác. |
| `features/notifications/api/notificationApi.ts` | Bốn API thông báo qua `lib/axiosClient.ts`, dùng Bearer/refresh token chung. |
| `features/notifications/types/notification.types.ts` | DTO và các loại thông báo. |
| `features/notifications/utils/notificationPresentation.ts` | Nhãn tiếng Việt, liên kết, thời gian và thông báo lỗi. |

Backend: `modules/notification/controller/NotificationController.java` → `NotificationService.java` → `NotificationRepository.java` → MongoDB. Backend lấy người dùng từ `Authentication`, frontend không gửi `userId` để chọn hộp thư.

## Hợp đồng API

Các đường dẫn dưới đây nối sau base URL API cấu hình ở frontend (thường đã có `/api`). Các response trả trực tiếp, không bọc bằng `ApiResponse.data`.

| Thao tác | API | Response |
| --- | --- | --- |
| Danh sách | `GET /notifications?page=0&size=20` | `{ content: NotificationResponse[], page: { size, number, totalElements, totalPages } }` |
| Số chưa đọc | `GET /notifications/unread-count` | `{ count: number }` |
| Đánh dấu một thông báo | `PATCH /notifications/{notificationId}/read` | DTO thông báo sau khi cập nhật. |
| Đọc tất cả | `PATCH /notifications/read-all` | `{ updatedCount: number }` |

`page` bắt đầu từ 0; backend cho phép `size` từ 1 đến 50. API hiện không có bộ lọc chưa đọc, xóa thông báo hoặc đánh dấu lại thành chưa đọc.

DTO quan trọng:

- `id`: ID của thông báo, dùng gọi PATCH. Không dùng `eventId` hoặc `entityId` thay thế.
- `read`: boolean, tên JSON chính xác là `read`, không phải `isRead`.
- `tripId`: có thể `null`, ví dụ thông báo kết quả xử lý báo cáo.
- `type`: nhãn/icon giao diện; loại chưa biết vẫn hiển thị nội dung bằng nhãn chung.
- `message`, `createdAt`: nội dung và thời điểm do backend cung cấp, hiển thị dưới dạng text.
- `eventId`: định danh sự kiện nguồn, backend dùng chống tạo trùng cho một người nhận.
- `entityType`, `entityId`: đối tượng liên quan, không mặc định là hoạt động trong lịch trình. Frontend hiện chỉ mở `/trips/{tripId}`, không dựng đường dẫn chi tiết chưa có.

## Đồng bộ và trạng thái

- Cache prefix `['notifications', userId]`; danh sách thêm `'list', page`, số chưa đọc thêm `'unread-count'`. Chuông và hộp thư chia sẻ query số chưa đọc.
- Chỉ truy vấn khi đã đăng nhập và có `userId`. Cache không persist vào storage, không dùng trang trước làm dữ liệu tạm cho trang sau.
- Poll mỗi 30 giây khi tab đang hoạt động, làm mới khi quay lại tab hoặc kết nối mạng lại. Đây là polling, không phải kênh SSE thông báo toàn tài khoản.
- Số chưa đọc lấy riêng từ backend, không tính từ 20 phần tử đang hiển thị. Badge lỗi không bị biến thành số 0; hộp thư lỗi không bị biến thành trạng thái rỗng.
- Khi PATCH bắt đầu, hủy các GET thông báo đang chạy để hạn chế response cũ ghi đè. Không cập nhật lạc quan trước khi server xác nhận, không tự retry PATCH.
- Sau PATCH từng thông báo, chỉ cập nhật phần tử có `id` tương ứng, sau đó tải lại số chưa đọc và các query đang mở. Khi lỗi mạng không rõ server đã ghi hay chưa, cũng tải lại để đối chiếu.
- `read-all` chỉ trả số đã cập nhật, không trả snapshot các ID. Frontend tải lại dữ liệu thật, không tự đánh dấu các thông báo mới vừa đến là đã đọc và không ép count về 0.
- Mutation chỉ cập nhật cache nếu vẫn là đúng tài khoản đang đăng nhập. Các thao tác đọc dùng chung trạng thái bận để tránh gửi đọc tất cả và đọc từng phần tử chồng nhau.
- Bấm **Mở chuyến đi** cũng gửi đánh dấu đã đọc nếu thông báo chưa đọc và không có thao tác đọc đang chạy. Chuyển trang không phải chờ PATCH; lỗi đánh dấu không chặn điều hướng. Thông báo không có `tripId` vẫn đọc được tại hộp thư.

## Backend tạo thông báo khi nào?

`TripNotificationEventListener` nghe `TripEvent`, ghi Activity Log rồi gọi `notifyTripMembers`. Không tạo thông báo cho chính actor của sự kiện.

| Sự kiện | Loại thông báo |
| --- | --- |
| `COMMENT_CREATED` | `COMMENT_ADDED` |
| `VOTE_UPDATED` | `VOTE_RESULT` |
| `MEMBERSHIP_UPDATED` | `MEMBER_JOINED` |
| `ITINERARY_UPDATED` | `ITINERARY_CHANGED` |
| `FINANCE_UPDATED` | `FINANCE_UPDATED` |
| Admin cập nhật trạng thái báo cáo | `REPORT_UPDATED`, gửi cho người báo cáo, không có `tripId`. |

Sửa/xóa bình luận không tạo thông báo trong listener hiện tại. Enum còn có `INVITATION_RECEIVED`, `EXPENSE_ADDED`, nhưng có enum không đồng nghĩa các luồng đó chắc chắn đang phát thông báo. Không tạo thông báo giả ở frontend để lấp khoảng trống của event backend.

## Kiểm tra thực tế

1. Đăng nhập tài khoản A, mở hộp thư bằng nút chuông. Kiểm tra trạng thái rỗng nếu chưa có dữ liệu.
2. Dùng tài khoản B thuộc cùng chuyến đi để thêm bình luận hoặc cập nhật lịch trình. Chờ tối đa chu kỳ polling hoặc bấm **Làm mới** ở tài khoản A.
3. Kiểm tra số chưa đọc, nội dung, thời gian, mở chuyến đi và trạng thái đã đọc sau khi quay lại hộp thư/F5.
4. Tạo thêm thông báo, bấm **Đọc tất cả** rồi F5; đối chiếu số chưa đọc từ API.
5. Với hơn 20 thông báo, kiểm tra trang trước/sau. Count chưa đọc là tổng mọi trang.
6. Đổi tài khoản; không hiển thị cache thông báo của tài khoản cũ. Thử tắt backend/mạng để kiểm tra lỗi và retry.
7. Thử trên màn hình nhỏ, bàn phím Tab/Enter và thông báo báo cáo không có chuyến đi nếu có dữ liệu tương ứng.

Đã chạy `npm.cmd test`: 14 test thông báo và 19 test ảnh; build thành công, lint không có lỗi (2 cảnh báo cũ). Test dùng Axios adapter giả lập và render component, không thay thế kiểm thử end-to-end hai tài khoản với backend/MongoDB thật. Chưa thực hiện kiểm thử tương tác trình duyệt hoặc luồng tài chính xuyên suốt.
