# Nhật ký chuyến đi

Nhánh: `feature/user-activity-log`. Đối chiếu backend `develop` ngày 06/12/2026.

## Mở giao diện

Đăng nhập → mở chuyến đi → bấm **Nhật ký** trên header planner. Cửa sổ hiển thị thay đổi mới nhất trước, chia theo ngày và phân trang 20 bản ghi.

Mọi thành viên hiện tại (`ORGANIZER`, `MEMBER`, `VIEWER`) đều được xem. Backend kiểm tra tư cách thành viên khi gọi API. Đây là nhật ký chỉ đọc, không có thao tác sửa/xóa bản ghi hoặc bộ lọc giả lập khi backend chưa hỗ trợ.

## Đường đi giữa các file

Đường dẫn dưới đây tính từ `src/`:

| File | Vai trò |
| --- | --- |
| `features/trip-planner/components/TripPlannerHeader.tsx` | Gắn nút **Nhật ký**, truyền ID/tên chuyến đi và danh sách thành viên. |
| `features/activity-log/components/ActivityLogButton.tsx` | Mở/đóng và tải module nhật ký khi cần; reset cửa sổ khi đổi chuyến đi hoặc tài khoản. |
| `features/activity-log/components/ActivityLogModal.tsx` | Modal chung, giữ trang đang xem; mỗi lần mở bắt đầu từ trang đầu. |
| `features/activity-log/components/ActivityLogFeed.tsx` | Trạng thái tải/rỗng/lỗi, phân trang, làm mới và tổng số bản ghi. |
| `features/activity-log/components/ActivityLogTimeline.tsx` | Nhóm theo ngày, hiển thị hành động, người thực hiện, thời gian và mô tả. |
| `features/activity-log/hooks/useActivityLogs.ts` | Query theo tài khoản/chuyến đi/trang và xử lý gợi ý làm mới từ SSE. |
| `features/activity-log/api/activityLogApi.ts` | GET API qua `lib/axiosClient.ts`, dùng Bearer/refresh token chung. |
| `features/activity-log/types/activityLog.types.ts` | Kiểu DTO và response phân trang. |
| `features/activity-log/utils/activityLogPresentation.ts` | Nhãn tiếng Việt, người thực hiện, nhóm ngày, định dạng giờ và lỗi. |
| `features/trip-planner/pages/TripPlannerPage.tsx` | Chuyển sự kiện từ kết nối `useTripEvents` sẵn có tới `useActivityLogSync`. |

Backend: `modules/audit/controller/ActivityLogController.java` → `ActivityLogService.listForTrip()` → kiểm tra membership → `ActivityLogRepository` → MongoDB.

## API và các key quan trọng

`GET /trips/{tripId}/activity-logs?page=0&size=20`, nối sau base URL API của ứng dụng (thường đã có `/api`).

Response là Spring `PagedModel` trực tiếp, không bọc bằng `ApiResponse.data`:

```ts
{
  content: ActivityLogResponse[],
  page: { size: number, number: number, totalElements: number, totalPages: number }
}
```

`page` bắt đầu từ 0, backend cho `size` từ 1 đến 50; sắp xếp `createdAt` giảm dần rồi `_id` giảm dần. Frontend giữ thứ tự này, không tự sắp xếp theo nhãn hoặc người thực hiện.

| Key DTO | Lưu ý |
| --- | --- |
| `id` | ID bản ghi, dùng làm React key; khác ID sự kiện hoặc đối tượng. |
| `tripId` | Phạm vi chuyến đi. Các log quản trị có `tripId = null` không thuộc endpoint nhật ký chuyến đi. |
| `actorId` | ID người thực hiện, có thể null. Đối chiếu với `members[].userId`, không phải `members[].id`. |
| `action` | Hành động cụ thể như `ITEM_CREATED`, `ROLE_CHANGED`, `EXPENSE_UPDATED`. |
| `entityType` | Nhóm sự kiện như `COMMENT_CREATED`, `VOTE_UPDATED`, `FINANCE_UPDATED`. Không mặc định là loại document hoặc đường dẫn frontend. |
| `entityId` | ID đối tượng liên quan, có thể null hoặc đối tượng đã bị xóa; giao diện không dựng liên kết chi tiết chưa được hỗ trợ. |
| `description` | Mô tả thật từ backend, render dưới dạng text. |
| `createdAt` | Thời điểm thay đổi. Nhóm ngày và hiển thị giờ cùng dùng múi giờ của trình duyệt. |

Người thực hiện được hiển thị là **Bạn** nếu trùng tài khoản hiện tại, hoặc tên từ danh sách thành viên. Đây là tên hiện tại, không phải snapshot tên lúc sự kiện xảy ra. Không tìm thấy tên thì dùng **Thành viên**; `actorId = null` thì ghi **Không rõ người thực hiện**, không tự quy thành hành động hệ thống.

## Đồng bộ và bảo vệ dữ liệu

- Query key: `['activity-logs', userId, tripId, page]`; prefix cho một chuyến đi là `['activity-logs', userId, tripId]`.
- Query chỉ chạy khi đã đăng nhập, có tài khoản và ID chuyến đi. Không persist cache vào storage; `gcTime = 0`, request GET nhận `AbortSignal` để hủy khi không còn dùng.
- Modal chỉ mount khi được mở. Không polling nhật ký khi đóng modal, không dùng dữ liệu trang/chuyến đi trước để lấp trạng thái đang tải.
- Khi modal mở, làm mới mỗi 30 giây, khi quay lại tab và khi kết nối mạng trở lại. Sau lỗi, dừng polling cho tới lần thử lại/focus/reconnect hoặc gợi ý SSE tiếp theo.
- Tận dụng kết nối SSE đang có trong planner, không mở thêm stream. Gộp các sự kiện liên tiếp trong 500 ms rồi invalidate đúng prefix của tài khoản/chuyến đi.
- Backend ghi log và gửi SSE bằng các listener riêng; 500 ms giảm khả năng đọc trước khi log được lưu, không bảo đảm thời điểm ghi. Polling và nút **Làm mới** bổ sung nếu log được lưu chậm hoặc SSE bị gián đoạn.
- Payload SSE chỉ là tín hiệu làm mới, không được chèn thành bản ghi giả trong timeline. Lấy bản ghi thật bằng GET sau đó.
- Timer làm mới được dọn khi đổi chuyến đi/tài khoản hoặc unmount, và kiểm tra lại tài khoản trước khi invalidate.
- GET lỗi hiển thị lỗi thay vì trạng thái rỗng. Nếu bị `403`, ẩn toàn bộ timeline đã cache; quyền cuối cùng do backend xác định.

## Nguồn tạo log ở backend

`TripNotificationEventListener` gọi `ActivityLogService.recordTripEvent` cho các sự kiện lịch trình, bình chọn, thêm/sửa/xóa bình luận, thành viên và tài chính. Log có thể ghi cả thao tác của chính người đang xem, khác thông báo vốn bỏ qua actor.

Backend chống ghi trùng theo `eventId`; response hiện không trả key này. Frontend không tự tạo log từ thay đổi UI, không bổ sung lịch sử của những thao tác trước khi backend có chức năng ghi nhật ký.

Các lệnh quản trị tài khoản và xử lý báo cáo dùng `ActivityLogService.record` với `tripId = null`; chúng không được hiển thị bằng API nhật ký chuyến đi này. Module ảnh hiện không phát event ghi log ảnh. Với tài chính, chỉ hiện những event mà backend thực sự phát.

## Kiểm tra thực tế

1. Mở chuyến đi → **Nhật ký**. Chuyến đi chưa có log phải hiển thị trạng thái rỗng.
2. Thêm/sửa/xóa bình luận, cập nhật lịch trình hoặc bình chọn, rồi mở nhật ký để đối chiếu nội dung và thời gian; thử cả thao tác của chính mình.
3. Mở cùng chuyến đi ở hai tài khoản. Khi một bên thao tác, kiểm tra bên đang mở nhật ký cập nhật qua SSE hoặc chu kỳ polling.
4. Với trên 20 bản ghi, kiểm tra phân trang và tổng số. Đóng/mở lại phải về trang đầu.
5. Dùng `VIEWER` để xem nhật ký; không có nút chỉnh sửa hoặc xóa log. Thử thu hồi membership để kiểm tra lỗi quyền.
6. Đổi tài khoản/chuyến đi, thử ngày có bản ghi gần nửa đêm và người thực hiện không còn trong danh sách thành viên.
7. Tắt backend/mạng rồi bấm làm mới: phải thấy lỗi và retry, không biến thành nhật ký rỗng.

Đã chạy 15 test mới cho nhật ký, cùng 33 test ảnh/thông báo: **48 test đạt**. Có kiểm tra contract API, phân trang, hiển thị lỗi, quyền xem của Viewer, phân tách cache và gộp/invalidate sự kiện SSE. Build thành công; lint có 2 cảnh báo cũ, không có lỗi. Test dùng transport giả lập và render component; chưa kiểm thử tương tác trình duyệt hoặc toàn bộ luồng với backend/MongoDB thật.
