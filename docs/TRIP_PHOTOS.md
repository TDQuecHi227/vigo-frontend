# Album ảnh theo hoạt động

Nhánh frontend: `feature/user-trip-photos`. Đối chiếu backend `develop` ngày 05/12/2026.

## Mở giao diện

Đăng nhập → mở chuyến đi → chọn **Ảnh** tại một hoạt động. Nút xuất hiện ở cả chế độ danh sách và ảnh, kể cả hoạt động chưa có địa điểm. Album gắn với `itemId`, không phải một album chung của chuyến đi.

## File và đường đi dữ liệu

Các đường dẫn dưới đây tính từ `src/`:

| File | Vai trò |
| --- | --- |
| `features/trip-planner/components/TimelineDaySection.tsx` | Nút **Ảnh**, gửi hoạt động được chọn lên trang planner. |
| `features/trip-planner/pages/TripPlannerPage.tsx` | Giữ `tripId`/`itemId` đang mở; chỉ tải module album khi cần. Truyền quyền và danh sách thành viên hiện tại. |
| `features/photos/components/ActivityPhotosModal.tsx` | Điều phối album, xem lớn, tải lên và xác nhận xóa. |
| `features/photos/hooks/usePhotos.ts` | TanStack Query, cập nhật cache sau thao tác, làm mới album và liên kết ảnh. |
| `features/photos/api/photoApi.ts` | GET danh sách, POST multipart, DELETE ảnh qua Axios chung. |
| `lib/axiosClient.ts` | Base URL, Bearer token và refresh token chung của ứng dụng. |
| `features/photos/api/photoDownload.ts` | Tải tệp từ URL ký sẵn bằng `fetch`, không gửi token ViGo sang Cloudinary. |
| `features/photos/utils/photoRules.ts` | Quyền, kiểm tra tệp/chú thích, thời hạn URL, thông báo lỗi. |
| `features/photos/types/photo.types.ts` | Kiểu DTO và dữ liệu gửi tải ảnh. |

Backend: `TripPhotoController` → `TripPhotoService` trong `modules/photo` → Cloudinary và repository lưu metadata. Backend giữ khóa Cloudinary; frontend không cần thêm API key.

## Hợp đồng API

Tiền tố: `/trips/{tripId}/itinerary/items/{itemId}/photos`, nối sau base URL API đang cấu hình ở frontend.

| Thao tác | Request | Response |
| --- | --- | --- |
| Xem album | `GET` tiền tố | `200`, mảng `TripPhotoResponse` trực tiếp. |
| Tải lên | `POST` tiền tố, multipart `file`, `caption` tùy chọn | `201`, DTO ảnh trực tiếp. |
| Xóa | `DELETE` tiền tố + `/{photoId}` | `204`, không có body. |

Không bọc các response này bằng `ApiResponse.data`. Khi upload, frontend bỏ header JSON để trình duyệt tự tạo multipart boundary; timeout riêng là 120 giây. Thanh tiến trình 100% chỉ có nghĩa gửi xong dữ liệu; chỉ báo thành công sau response `201`.

Các key quan trọng:

- `id`: ID ảnh, dùng xóa và chọn ảnh trong trình xem.
- `tripId`, `itineraryItemId`: phạm vi album, không dùng ID địa điểm thay thế.
- `uploaderUserId`: xác định ảnh của mình và quyền xóa.
- `downloadUrl`, `downloadUrlExpiresAt`: URL ký sẵn và thời điểm hết hạn; không lưu cố định vào localStorage.
- `caption`, `createdAt`, `format`, `fileSizeBytes`, `width`, `height`: dữ liệu hiển thị từ backend.
- Query key: `['trip-photos', tripId, itemId, userId]`, tách dữ liệu theo tài khoản, chuyến đi và hoạt động.

## Quyền và giới hạn

| Vai trò trong chuyến đi | Xem/tải xuống | Tải lên | Xóa |
| --- | --- | --- | --- |
| `ORGANIZER` | Có | Có | Mọi ảnh trong album. |
| `MEMBER` | Có | Có | Ảnh do mình tải lên. |
| `VIEWER` | Có | Không | Ảnh do mình tải lên trước khi đổi quyền. |

Backend vẫn là nơi quyết định quyền cuối cùng. Frontend ẩn thao tác không phù hợp và hiển thị lỗi khi quyền thay đổi.

Chấp nhận một ảnh mỗi lần: JPEG, PNG, WebP, tối đa `10 * 1024 * 1024` byte; chú thích tối đa 500 ký tự. Có kéo thả, xem trước và kiểm tra trình duyệt đọc được ảnh trước khi gửi. Ảnh HEIC/GIF cần chuyển sang định dạng được hỗ trợ.

## Cơ chế cần lưu ý

- Album đang mở tự truy vấn lại mỗi 5–30 giây tùy thời hạn URL và khi quay lại cửa sổ. Không có sự kiện SSE ảnh trong backend hiện tại.
- URL backend có thời hạn khoảng 5 phút. Cache giữ URL còn hạn để tránh tải lại mọi ảnh mỗi lần polling, thay URL khi gần hết hạn. **Làm mới album** buộc lấy liên kết mới và thử lại ảnh lỗi.
- Nếu truy vấn album lỗi, giao diện hiện lỗi thay vì coi là album rỗng. Khi bị từ chối quyền, các ảnh đã cache cũng bị ẩn.
- Upload/delete không tự retry. Nếu mất mạng sau khi gửi, hãy làm mới album trước khi thử lại để kiểm tra thao tác đã tới server hay chưa.
- Xóa cần xác nhận; chỉ gỡ ảnh khỏi cache sau khi backend trả thành công. Đóng album bị chặn khi upload/delete đang chạy.
- Tải xuống dùng Blob để tạo tệp cục bộ. Nếu trình duyệt không cho đọc tệp trực tiếp từ Cloudinary, giao diện cung cấp **Mở ảnh gốc để lưu**. Không hiển thị thông báo giả rằng hệ điều hành đã lưu tệp.
- Preview và tệp tải xuống dùng object URL, được thu hồi khi không còn dùng. Request bị hủy khi component bị tháo khỏi cây giao diện.

## Cấu hình và cách kiểm tra thực tế

Backend cần `CLOUDINARY_ENABLED=true`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`; `CLOUDINARY_UPLOAD_FOLDER` mặc định `vigo/trip-photos`. Các giá trị bí mật chỉ đặt ở backend. Cấu hình thiếu sẽ trả lỗi dịch vụ, không phải album rỗng.

Backend hiện đặt cả `max-file-size` và `max-request-size` là 10 MB. Một tệp sát mức tối đa có thể vượt tổng request do multipart overhead và bị `413`; chọn ảnh nhỏ hơn nếu gặp trường hợp này.

Thử với tài khoản và chuyến đi thật:

1. Mở album của hoạt động chưa có địa điểm; kiểm tra trạng thái rỗng.
2. Chọn/kéo một PNG nhỏ, nhập chú thích, kiểm tra preview và tải lên. F5 rồi mở lại để xác nhận ảnh được lưu trên server.
3. Mở ảnh lớn, chuyển ảnh bằng nút hoặc phím trái/phải, tải xuống và kiểm tra tệp.
4. Mở cùng album bằng thành viên khác; kiểm tra polling và quyền xóa. Thử `VIEWER` để xác nhận không có form upload.
5. Bấm xóa rồi hủy; ảnh vẫn còn. Xác nhận xóa, mở lại album để kiểm tra backend đã xóa.
6. Giữ album mở hơn 5 phút, quay lại cửa sổ và thử làm mới để kiểm tra URL mới.

`npm.cmd test` chạy 19 bài kiểm thử với transport giả lập và render component, bao gồm multipart, quyền, cache, URL hết hạn và xử lý lỗi. `npm.cmd run build` và `npm.cmd run lint` đã chạy thành công (lint còn 2 cảnh báo cũ). Chưa kiểm thử upload/download/delete xuyên suốt với Cloudinary thật hoặc tương tác trong trình duyệt; cấu hình có giá trị chưa chứng minh thông tin Cloudinary hợp lệ.
