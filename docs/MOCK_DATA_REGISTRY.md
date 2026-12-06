# ViGo — Sổ Tay Quản Lý Dữ Liệu Mock & Lộ Trình Chuyển Đổi API Thật
*(Mock Data Registry & Real API Migration Roadmap)*

> **Tài liệu tham chiếu**: `docs/MOCK_DATA_REGISTRY.md`  
> **Cập nhật lần cuối**: 2026-11-03  
> **Mục đích**: Ghi nhận toàn bộ các vị trí đang sử dụng dữ liệu giả lập (Mock Data) trên giao diện Frontend (đặc biệt là Landing Page, Marketing, Dashboard), cấu trúc dữ liệu, và hướng dẫn chuyển đổi khi Backend `vigo_BE` cung cấp API chính thức.

---

## 1. Danh Mục Dữ Liệu Mock Trên Landing Page (`/`)

### 1.1. Thống Kê & Chỉ Số Nổi Bật (`landingStats`)
- **Vị trí file mock**: `src/features/marketing/data/landingMockData.ts` (`landingStats`)
- **Component sử dụng**: `src/features/marketing/pages/LandingPage.tsx` (Mục 5: *Press Mentions & High-Impact Stats*)
- **Dữ liệu hiện tại**:
  - `8 triệu+`: Người dùng trên toàn cầu
  - `33K+`: Đánh giá 5 sao từ du khách
  - `4.9 ★`: Trên App Store & Google Play
- **Lộ trình kết nối API thật**:
  - **Endpoint dự kiến**: `GET /api/public/landing-metrics`
  - **Response DTO dự kiến**:
    ```typescript
    interface LandingMetricsResponse {
      totalUsersFormatted: string; // e.g. "8 triệu+" hoặc "8.2M+"
      fiveStarReviewsCount: string; // e.g. "33K+"
      averageStoreRating: number;   // e.g. 4.9
      totalTripsCreated?: number;   // e.g. 150000
    }
    ```
  - **Các bước sửa đổi khi có API**:
    1. Tạo hàm gọi API trong `src/features/marketing/api/marketingApi.ts`: `fetchLandingMetrics()`.
    2. Sử dụng TanStack Query `useQuery({ queryKey: ['landing-metrics'], queryFn: fetchLandingMetrics })`.
    3. Fallback về `landingStats` nếu API đang tải hoặc gặp lỗi.

---

### 1.2. Trích Dẫn & Đánh Giá Báo Chí (`pressMentions`)
- **Vị trí file mock**: `src/features/marketing/data/landingMockData.ts` (`pressMentions`)
- **Component sử dụng**: `src/features/marketing/pages/LandingPage.tsx` (Mục 5: *Press Mentions & High-Impact Stats*)
- **Dữ liệu hiện tại**:
  - `TechCrunch`: "Công cụ lập kế hoạch tốt nhất cho du lịch nhóm"
  - `lifehacker`: "Thay thế hoàn toàn bảng tính Excel truyền thống"
  - `TIME`: "Top 5 ứng dụng du lịch không thể thiếu"
  - `Forbes`: "Trải nghiệm bản đồ cộng tác trực quan đỉnh cao"
- **Lộ trình kết nối API thật**:
  - **Endpoint dự kiến**: `GET /api/public/press-mentions`
  - **Ghi chú**: Dữ liệu này thường tĩnh hoặc quản lý qua CMS/Admin Panel. Khi chưa có API, có thể giữ file mock hoặc lấy từ file cấu hình động.

---

### 1.3. Đánh Giá Từ Du Khách Thực Tế (`userReviews`)
- **Vị trí file mock**: `src/features/marketing/data/landingMockData.ts` (`userReviews`)
- **Component sử dụng**: `src/features/marketing/pages/LandingPage.tsx` (Mục 3: *Social Proof Reviews Section*)
- **Dữ liệu hiện tại**: 6 đánh giá khách hàng (Linh Đan, Hoàng Bách, Phương Thảo, Quang Huy, Mai Chi, Tuấn Dũng) kèm avatar, số sao và nội dung chi tiết từ Stitch design.
- **Lộ trình kết nối API thật**:
  - **Endpoint dự kiến**: `GET /api/public/featured-testimonials`
  - **Response DTO dự kiến**:
    ```typescript
    interface TestimonialResponse {
      id: string;
      authorName: string;
      authorRole: string;
      avatarUrl?: string;
      rating: number; // 1-5
      content: string;
      tripDestination?: string;
    }
    ```
  - **Các bước sửa đổi**: Thay thế hook trong `LandingPage.tsx` để render động danh sách review được duyệt từ backend.

---

### 1.4. Danh Sách Điểm Đến Phổ Biến (`destinations`)
- **Vị trí file mock**: Khai báo trực tiếp trong `src/features/marketing/pages/LandingPage.tsx` (`destinations`)
- **Dữ liệu hiện tại**: 4 địa danh (Đà Nẵng & Hội An, Hà Giang, Phú Quốc, Đà Lạt) kèm link ảnh Unsplash và số chuyến đi ước tính.
- **Lộ trình kết nối API thật**:
  - **Endpoint dự kiến**: `GET /api/destinations/trending` hoặc `GET /api/public/popular-destinations`
  - **Response DTO dự kiến**:
    ```typescript
    interface PopularDestinationResponse {
      id: string;
      slug: string;
      name: string;
      thumbnailUrl: string;
      activeTripsCount: number; // e.g. 1240
    }
    ```

---

## 2. Danh Mục Dữ Liệu Mock Khác Trong Hệ Thống

| Phân Hệ | File Mock | Component / Hook Sử Dụng | Mục Đích | Endpoint Backend Tương Lai |
|---|---|---|---|---|
| **Dashboard** | `src/features/dashboard/data/communityGuides.ts` | `CommunityGuidesFeed.tsx` | 4 thẻ lịch trình mẫu do cộng đồng chia sẻ | `GET /api/community/guides` hoặc `GET /api/templates/public` |
| **Auth Preview** | `src/config/env.ts` (`VITE_ENABLE_MOCK`) | Toàn bộ các Modal trong `src/features/auth/` | Cho phép chạy thử luồng đăng ký, quên mật khẩu, nhập OTP `123456` mà không cần gửi email thật | Backend Spring Boot `vigo_BE` (`POST /auth/register`, `POST /auth/forgot-password`, `POST /auth/reset-password`) |
| **Trip Photos** | Không dùng dữ liệu mock | `features/photos/` và `TripPlannerPage.tsx` | Album theo hoạt động, tải lên/xem/tải xuống/xóa qua API thật; xem [luồng và kiểm thử](TRIP_PHOTOS.md) | `GET/POST /api/trips/{tripId}/itinerary/items/{itemId}/photos`, `DELETE .../photos/{photoId}` |
| **Notifications** | Không dùng dữ liệu mock | `features/notifications/`, header ứng dụng và planner | Hộp thư phân trang, số chưa đọc, đánh dấu từng thông báo/đọc tất cả; xem [luồng và kiểm thử](NOTIFICATIONS.md) | `GET /api/notifications`, `GET .../unread-count`, `PATCH .../{notificationId}/read`, `PATCH .../read-all` |
| **Activity Log** | Không dùng dữ liệu mock | `features/activity-log/`, header và SSE của planner | Nhật ký chuyến đi chỉ đọc, chia theo ngày, phân trang, tự làm mới; xem [luồng và kiểm thử](ACTIVITY_LOG.md) | `GET /api/trips/{tripId}/activity-logs` |
| **Trip Finance** | Sắp triển khai | Sidebar Planner & Settlement Modal | Dữ liệu chia tiền, chi tiêu & quyết toán công nợ nhóm | `GET /api/trips/{tripId}/expenses` & `POST /api/trips/{tripId}/settlement` |

---

## 3. Quy Trình Chuẩn Khi Chuyển Đổi Sang API Thật (Step-by-step Migration)

Khi đội ngũ Backend `vigo_BE` hoàn tất các Controller tương ứng:
1. **Kiểm tra hợp đồng API (Contract Check)**: Đối chiếu Response JSON của Backend với các interface trong `src/features/<module>/types/`.
2. **Khai báo hàm gọi API**: Thêm method vào API Client tương ứng (ví dụ: `src/features/marketing/api/marketingApi.ts`).
3. **Tạo React Query Hook**: Sử dụng `@tanstack/react-query` với caching và staleTime phù hợp (dữ liệu landing page nên để `staleTime: 1000 * 60 * 30` - 30 phút).
4. **Cung cấp Fallback**: Giữ file mock làm giá trị `initialData` hoặc `fallback` khi API offline để đảm bảo trang Landing Page luôn hiển thị chỉn chu mà không bị trắng trang.
5. **Cập nhật tài liệu**: Đánh dấu trạng thái `[Hoàn thành]` cho mục tương ứng trong tệp này và trong `docs/FE_IMPLEMENTATION_PLAN.md`.

