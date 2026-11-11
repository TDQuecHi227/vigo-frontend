# ViGo — Kế Hoạch Triển Khai Kiến Trúc Frontend (Frontend Implementation Plan)

> **Tài liệu**: Frontend Architectural Blueprint & Phased Implementation Plan  
> **Dự án**: ViGo — Nền tảng lập kế hoạch chuyến đi cộng tác thời gian thực  
> **Phiên bản**: 1.0.0 (Ngày phê duyệt kiến trúc: 2026-10-30)  
> **Tác giả**: Senior Frontend Architect  
> **Trạng thái**: Trình phê duyệt (Pending User Approval)  

> **Cập nhật triển khai**: Phần hiện trạng dưới đây mô tả thời điểm lập kế hoạch. Nền tảng và nhóm giao diện xác thực đã được triển khai tiếp; xem [AUTH_UI_IMPLEMENTATION.md](./AUTH_UI_IMPLEMENTATION.md) để biết cấu trúc file thực tế, route, cách chạy và khác biệt với API backend hiện tại. Giai đoạn 1 chưa hoàn tất toàn bộ: trang quản lý phiên và kiểm thử tích hợp backend vẫn còn.

---

## 1. Tổng Quan & Phân Tích Hiện Trạng Repository

### 1.1. Công Nghệ Hiện Tại Của Repository
- **Môi trường & Công cụ**: React 19 / Vite 6 / TypeScript 5.7+ / Tailwind CSS v4 (`@tailwindcss/vite`).
- **Phân tích mã nguồn (`src/`)**: Hiện tại là khung khởi tạo mặc định (starter skeleton) với `App.tsx` mẫu, chưa có hệ thống định tuyến (router), chưa có tầng quản lý state, chưa có HTTP client cấu hình JWT, và chưa có thư viện giao diện/form.
- **Tệp cấu hình**:
  - `vite.config.ts`: Đã tích hợp plugin React và Tailwind CSS v4. Cần bổ sung alias `@/` ánh xạ tới thư mục `src/`.
  - `tsconfig.app.json`: Cần bổ sung `compilerOptions.paths` (`@/*: ["src/*"]`) để đồng bộ với Vite alias.
  - `src/index.css`: Đang thiết lập mặc định `color-scheme: dark;` và font `Inter`. Cần chuẩn hóa theo `DESIGN.md` sang Light Theme (`color-scheme: light;`), phông nền canvas `#F8FAFC`, và font `'Plus Jakarta Sans', sans-serif`.

### 1.2. Phân Tích Hệ Thống Thiết Kế (Cập nhật Bộ Nhận Diện Thương Hiệu 2026-11-02)
- **Logo chính thức**: Sử dụng biểu tượng chữ V cách điệu ghim vị trí + biểu tượng G kết hợp chữ ViGo màu Cam rực rỡ (`#FF6500`).
- **Bảng màu chuẩn hóa (Chỉ dùng Cam - Trắng - Đen)**:
  - *Màu Cam thương hiệu*: `#FF6500` (Hover: `#E55A00`, Nền nhạt: `#FFF7ED`, Điểm nhấn: `#EA580C`).
  - *Màu Đen / Xám đậm*: `#0F172A` / `#000000` (Tiêu đề, nút chính, văn bản chính).
  - *Màu Trắng & Nền sáng*: `#FFFFFF` (Bề mặt thẻ, modals), `#F8FAFC` (Nền canvas).
  - *Quyết định*: **Bỏ toàn bộ màu xanh (teal, blue, cyan, emerald)** trên toàn bộ hệ thống giao diện theo chỉ đạo sản phẩm.
- **Ngôn ngữ**: 100% Tiếng Việt trên toàn bộ ứng dụng.

### 1.3. Báo Cáo Khoảng Trống Thiết Kế & Hợp Đồng API (Gaps Identification)
Đối chiếu giữa yêu cầu sản phẩm ViGo, thiết kế Stitch và hiện trạng Backend Spring Boot (`vigo_BE`):

| Hạng Mục | Hiện Trạng Stitch | Hiện Trạng Backend (`vigo_BE`) | Khoảng Trống (Gap) & Giải Pháp Kiến Trúc |
|---|---|---|---|
| **Chia sẻ chi phí & Quyết toán (Finance)** | Chỉ có mini-card tóm tắt ngân sách trên Sidebar bên trái | Model `Expense` & `Settlement` đã có cấu trúc MongoDB, nhưng **chưa có Controller/Endpoints** | **Gap giao diện & API**: Cần thiết kế modal "Thêm chi tiêu", danh sách chi tiêu nhóm, bộ tính toán chia tiền (EQUAL/CUSTOM), và hộp thoại xác nhận thanh toán công nợ. Frontend sẽ dựng Mock API Service trước. |
| **Album ảnh chuyến đi (Trip Photos)** | Chưa có màn hình trong Stitch | Model `TripPhoto` mới chỉ là khung trống (`_id`) | **Gap giao diện & API**: Cần đặc tả giao diện lưới ảnh (Photo Grid), tải ảnh lên (drag & drop upload), và xem ảnh phóng to (Lightbox). Sẽ triển khai tầng Mock Store. |
| **Mẫu lịch trình đề xuất (Templates)** | Dashboard có mục danh sách thẻ "Cộng đồng đề xuất" | Model `ItineraryTemplate` mới chỉ là khung trống (`_id`) | **Gap chi tiết**: Đã có UI thẻ ngoài Dashboard; cần bổ sung modal/trang xem chi tiết lịch trình mẫu và nút "Nhân bản vào chuyến đi của tôi" (Fork Template). |
| **Quản lý thành viên (Member & Role)** | Stitch chỉ có avatar stack và trang Thẻ lời mời | Controller `TripMemberController` đã hoàn thiện đầy đủ (`GET`, `PATCH role`, `DELETE`, `DELETE /me`) | **Gap giao diện**: Cần thiết kế Dialog/Drawer "Quản lý thành viên" để Organizer phân quyền (`ORGANIZER`, `MEMBER`, `VIEWER`), xóa thành viên hoặc xem danh sách lời mời. |
| **Trung tâm thông báo (Notifications)** | Có icon chuông trên Header nhưng chưa có dropdown flyout | Model `Notification` & hạ tầng SSE đã chuẩn bị trong kiến trúc backend | **Gap giao diện**: Cần thiết kế Flyout Dropdown danh sách thông báo thời gian thực với phân loại badge theo `NotificationType`. |
| **Giao diện di động cho Planner** | Stitch chỉ có bản Desktop 3 cột (`2560 × 2048`) | Không áp dụng (thuộc phía client) | **Gap UX Mobile**: Cần triển khai thanh điều hướng dưới đáy (Bottom Navigation) để chuyển đổi giữa 3 tab: `Lịch trình`, `Biểu quyết`, `Bản đồ`. |
| **Số liệu & Social Proof Landing Page** | Màn hình `0a649af9a1664b4eb19574f6b5da5294` có 3 số liệu lớn (8M+, 33K+, 4.9★), 4 trích dẫn báo chí, 6 đánh giá người dùng | Chưa có Controller/Endpoints cho Public Metrics | **Quản lý Mock Data**: Lưu tại `src/features/marketing/data/landingMockData.ts`. Xem tài liệu lộ trình chuyển đổi API tại [MOCK_DATA_REGISTRY.md](./MOCK_DATA_REGISTRY.md). |

---

## 2. Ánh Xạ Màn Hình Stitch Sang Route Ứng Dụng (Screen-to-Route Mapping)

Toàn bộ màn hình Stitch được ánh xạ trực tiếp sang các route chuẩn RESTful:

| Mã Màn Hình Stitch | Đường Dẫn (Route) | Phân Hệ (Module) | Layout Sử Dụng | Vai Trò & Mô Tả Giao Diện | Yêu Cầu Auth |
|---|---|---|---|---|---|
| `0a649af9a1664b4eb19574f6b5da5294` | `/` | `marketing` | `PublicLayout` | Landing Page giới thiệu sản phẩm ViGo (hero banner, tính năng nổi bật, phản hồi người dùng, bảng so sánh, chân trang). | Không (nếu đã login sẽ chuyển sang `/home`) |
| `ed3d99575fdb4c1ba4c26022da4a81c3` | `/login` (hoặc modal query `?auth=login`) | `auth` | `ModalDialogLayout` | Modal Đăng nhập: Đăng nhập mạng xã hội (Google, FB, Apple), form email/mật khẩu, liên kết quên mật khẩu & đăng ký. | Không |
| `d309ddd13ec248dfaa73a8dcad61ec97` | `/register` (hoặc modal query `?auth=register`) | `auth` | `ModalDialogLayout` | Modal Đăng ký: Họ tên, email, mật khẩu, điều khoản dịch vụ, CTA đăng ký nút trắng chữ xanh. | Không |
| `e0ba8a1bbc63435ab6bcf8e968fff4de` | `/forgot-password/step-1` | `auth` | `ModalDialogLayout` | Quên mật khẩu Bước 1: Nhập email nhận mã OTP, thanh tiến trình 1/3. | Không |
| `6df6ac38b4c44edf86db21d06435859e` | `/forgot-password/step-2` | `auth` | `ModalDialogLayout` | Quên mật khẩu Bước 2: Nhập OTP 6 số, đặt mật khẩu mới, kiểm tra độ mạnh mật khẩu, thanh tiến trình 2/3. | Không |
| `77a1874f3fcb451988a651d6386ea52c` | `/forgot-password/step-3` | `auth` | `ModalDialogLayout` | Quên mật khẩu Bước 3: Thông báo thành công với huy hiệu tích xanh, nút quay lại đăng nhập. | Không |
| `58c1f6a1f36b424ca6a7e22c654cc8a5` | `/home` (chuyển hướng từ `/dashboard`) | `dashboard` | `AppHeaderLayout` | Trang chủ người dùng: Banner khám phá, chuyến đi gần đây, bản đồ hộ chiếu, danh sách chuyến đi của bạn & mẫu cộng đồng. | **Bắt buộc** |
| *(Màn hình mở rộng)* | `/trips/create` | `trip` | `ModalDialogLayout` | Modal tạo chuyến đi mới (Tên, điểm đến, ngày bắt đầu - kết thúc, ngân sách dự tính). | **Bắt buộc** |
| `3a0861875d324aacaedfa8a3b9b3011b`<br>`c0260fd6c0fb44c1a5f166bf7b9f9fe7` | `/trips/:tripId` | `trip-planner` | `TripCanvasLayout` | Canvas cộng tác thời gian thực 3 cột: Timeline lịch trình, Omnibox tìm kiếm địa điểm, Smart Dropzone, thẻ biểu quyết, bản đồ vệ tinh. | **Bắt buộc** |
| `9a5be837fa2749c4bc12b8f8543a741c`<br>`a261ada0a6d64ae88608956cdbbc11c7` | `/invitations/:invitationCode` | `invitation` | `MinimalPublicLayout` | Thẻ lời mời tham gia chuyến đi (bản Desktop & Mobile): Thông tin người mời, ảnh bìa, thẻ địa danh, avatar thành viên, nút "Tham gia chuyến đi". | Không (yêu cầu đăng nhập khi ấn Tham gia) |
| *(Gap mở rộng)* | `/trips/:tripId/expenses` | `finance` | `TripCanvasLayout` | Bảng quản lý chi tiêu nhóm, chia tiền và theo dõi thanh toán công nợ. | **Bắt buộc** |
| *(Gap mở rộng)* | `/trips/:tripId/photos` | `photo` | `TripCanvasLayout` | Album lưu trữ và chia sẻ ảnh chung của chuyến đi. | **Bắt buộc** |
| *(Gap mở rộng)* | `/templates/:templateId` | `template` | `AppHeaderLayout` | Chi tiết lịch trình mẫu gợi ý và chức năng sao chép vào chuyến đi mới. | Không / Bắt buộc khi sao chép |
| *(Hệ thống)* | `/settings/sessions` | `auth` | `AppHeaderLayout` | Quản lý thiết bị đăng nhập và đăng xuất từ xa (`/auth/sessions`). | **Bắt buộc** |
| *(Hệ thống)* | `*` | `common` | `EmptyLayout` | Trang báo lỗi 404 Not Found thân thiện. | Không |

---

## 3. Kiến Trúc Thư Mục Tính Năng (Feature-Based Folder Structure)

Cấu trúc mã nguồn tổ chức theo nguyên lý **Feature-Sliced Design / Modular Domain Architecture**, tương thích chặt chẽ với cấu trúc Modular Monolith của Backend:

```text
vigo_FE/
├── docs/                                  # Tài liệu kiến trúc & kế hoạch triển khai
│   └── FE_IMPLEMENTATION_PLAN.md
├── public/                                # Tài nguyên tĩnh không qua đóng gói
│   ├── favicon.ico
│   └── images/
├── src/
│   ├── app/                               # Khung khởi tạo ứng dụng
│   │   ├── App.tsx                        # Root component bao bọc các Providers
│   │   ├── routes.tsx                     # Định nghĩa React Router v7
│   │   └── providers/                     # Cấu hình Providers dùng chung
│   │       ├── AuthProvider.tsx           # Quản lý context xác thực & khôi phục phiên
│   │       ├── QueryProvider.tsx          # Cấu hình TanStack Query Client & cache
│   │       └── ToastProvider.tsx          # Toaster thông báo toàn cục (Sonner)
│   ├── assets/                            # Hình ảnh, logo, vector thương hiệu ViGo
│   │   ├── icons/
│   │   └── images/
│   ├── components/                        # Thư viện UI tái sử dụng toàn cục
│   │   ├── ui/                            # Design tokens & atoms cơ bản
│   │   │   ├── Button.tsx                 # Full-pill CTA (#E5750E) & Auth Button (#FFFFFF)
│   │   │   ├── Input.tsx                  # Input chuẩn cao 52px, bo góc 12px, kèm icon
│   │   │   ├── OtpInput.tsx               # Cụm 6 ô nhập mã OTP tự động nhảy tiêu điểm
│   │   │   ├── Badge.tsx                  # Huy hiệu trạng thái, nhãn phân loại, pin số thứ tự
│   │   │   ├── Avatar.tsx                 # Avatar người dùng kèm vòng tròn hiện diện (presence)
│   │   │   ├── AvatarGroup.tsx            # Cụm avatar xếp chồng viền 2px trắng (-space-x-2)
│   │   │   ├── Modal.tsx                  # Hộp thoại modal bo góc 24px, backdrop mờ
│   │   │   ├── ProgressBar.tsx            # Thanh tiến trình wizard & biểu quyết
│   │   │   └── SegmentedControl.tsx       # Bộ nút chuyển tab (Thảo luận / Bản đồ)
│   │   ├── feedback/                      # Trạng thái phản hồi người dùng
│   │   │   ├── SkeletonLoader.tsx         # Khung xương loading cho thẻ & danh sách
│   │   │   ├── EmptyState.tsx             # Giao diện khi chưa có dữ liệu
│   │   │   └── ErrorBoundary.tsx          # Bắt lỗi sập ứng dụng React
│   │   └── maps/                          # Thành phần bản đồ Google Maps dùng chung
│   │       ├── GoogleMapCanvas.tsx        # Bản đồ tương tác bọc Google Maps JS API
│   │       └── PlaceMapPin.tsx            # Marker địa điểm đánh số đồng bộ timeline
│   ├── config/                            # Cấu hình & biến môi trường
│   │   ├── env.ts                         # Type-safe ENV (API_URL, GOOGLE_MAPS_KEY)
│   │   └── constants.ts                   # Hằng số ứng dụng, regex, pagination defaults
│   ├── features/                          # Các phân hệ nghiệp vụ độc lập (Feature Modules)
│   │   ├── auth/                          # Phân hệ Xác thực & Phiên làm việc
│   │   │   ├── api/authApi.ts             # Gọi API: /auth/login, /auth/register, /auth/me...
│   │   │   ├── components/                # LoginModal, RegisterModal, ForgotPasswordWizard...
│   │   │   ├── hooks/useAuth.ts           # Hook xử lý đăng nhập, đăng ký, đăng xuất
│   │   │   ├── stores/authStore.ts        # Zustand: lưu token, thông tin user, trạng thái
│   │   │   └── types/auth.types.ts        # DTO interfaces khớp ApiResponse backend
│   │   ├── dashboard/                     # Phân hệ Trang chủ Khám phá
│   │   │   ├── api/dashboardApi.ts
│   │   │   ├── components/                # HeroBanner, RecentTripsFeed, CommunityGuides...
│   │   │   └── hooks/useDashboardData.ts
│   │   ├── trip/                          # Phân hệ Quản lý chuyến đi (CRUD cơ bản)
│   │   │   ├── api/tripApi.ts             # Gọi API /trips (GET, POST, PATCH, DELETE)
│   │   │   ├── components/                # TripCard, CreateTripModal, TripHeader
│   │   │   ├── hooks/useTrips.ts          # TanStack Query hooks cho trips
│   │   │   └── types/trip.types.ts
│   │   ├── trip-planner/                  # Phân hệ Canvas Lập kế hoạch 3 cột
│   │   │   ├── api/plannerApi.ts          # API timeline, địa điểm, tìm kiếm
│   │   │   ├── components/                # ItineraryTimeline, ItineraryPlaceCard,
│   │   │   │                              # OmniboxSearch, SmartDropzone, FloatingReactionDock,
│   │   │   │                              # VotingComparisonCard, CollabRightDock
│   │   │   ├── hooks/useItinerary.ts      # Quản lý kéo thả, sắp xếp lịch trình
│   │   │   ├── hooks/useVoting.ts         # Biểu quyết thời gian thực
│   │   │   ├── stores/plannerStore.ts     # State cục bộ: ngày đang chọn, panel đóng/mở
│   │   │   └── types/planner.types.ts
│   │   ├── trip-member/                   # Phân hệ Thành viên & Lời mời
│   │   │   ├── api/memberApi.ts           # Gọi API /trips/{id}/members & invitations
│   │   │   ├── components/                # MemberListModal, MemberRoleSelect, InvitationCard
│   │   │   └── hooks/useTripMembers.ts
│   │   ├── finance/                       # Phân hệ Quản lý Chi tiêu & Quyết toán
│   │   │   ├── api/financeApi.ts          # Mock/Real API cho chi phí & thanh toán
│   │   │   ├── components/                # ExpenseList, AddExpenseModal, SplitCalculator,
│   │   │   │                              # SettlementCard
│   │   │   └── types/finance.types.ts
│   │   ├── photo/                         # Phân hệ Album ảnh chuyến đi
│   │   │   ├── api/photoApi.ts            # Tải ảnh, danh sách ảnh
│   │   │   ├── components/                # PhotoGrid, PhotoUploader, PhotoLightbox
│   │   │   └── types/photo.types.ts
│   │   ├── notification/                  # Phân hệ Thông báo & SSE thời gian thực
│   │   │   ├── api/sseClient.ts           # Quản lý luồng Server-Sent Events với auto-reconnect
│   │   │   ├── components/                # NotificationBell, NotificationDropdown
│   │   │   └── hooks/useNotifications.ts
│   │   └── template/                      # Phân hệ Lịch trình mẫu từ Quản trị viên
│   │       ├── api/templateApi.ts
│   │       ├── components/                # TemplateCard, TemplateDetailModal
│   │       └── types/template.types.ts
│   ├── hooks/                             # Custom hooks tiện ích toàn cục
│   │   ├── useDebounce.ts                 # Trì hoãn input phục vụ tìm kiếm Omnibox
│   │   ├── useMediaQuery.ts               # Kiểm tra breakpoint responsive (Mobile/Desktop)
│   │   └── useClickOutside.ts             # Đóng flyout dropdown khi click ra ngoài
│   ├── layouts/                           # Khung bố cục trang tái sử dụng
│   │   ├── PublicLayout.tsx               # Header trong suốt/mờ + Footer cho Landing Page
│   │   ├── AppHeaderLayout.tsx            # Header đăng nhập + thanh tìm kiếm + chuông thông báo
│   │   ├── TripCanvasLayout.tsx           # Canvas 3 cột chuyên biệt cho việc lập kế hoạch
│   │   └── ModalDialogLayout.tsx          # Khung modal căn giữa màn hình với backdrop mờ
│   ├── lib/                               # Cấu hình thư viện bên thứ 3
│   │   ├── axiosClient.ts                 # Axios instance, gắn Bearer token, interceptor 401
│   │   ├── queryClient.ts                 # Cấu hình TanStack Query cache & stale times
│   │   └── mocks/                         # Bộ dữ liệu mẫu & giả lập API (Mock Service Worker/Stubs)
│   │       ├── mockItinerary.ts
│   │       ├── mockFinance.ts
│   │       └── mockPhotos.ts
│   ├── styles/                            # Định nghĩa style mở rộng & tokens
│   │   └── design-tokens.css              # Biến CSS ánh xạ chính xác mã màu của DESIGN.md
│   ├── types/                             # Khai báo kiểu TypeScript chung cho toàn dự án
│   │   ├── api.types.ts                   # Cấu trúc ApiResponse<T>, PageResponse<T>
│   │   └── common.types.ts
│   └── utils/                             # Các hàm tiện ích thuần túy
│       ├── formatters.ts                  # Định dạng tiền tệ VNĐ, định dạng ngày tháng
│       └── storage.ts                     # Thao tác an toàn với LocalStorage
├── index.html                             # Khởi tạo phông Plus Jakarta Sans & Material Symbols
└── vite.config.ts
```

---

## 4. Kho Linh Kiện Giao Diện Dùng Chung (Reusable Component Inventory)

| Tên Linh Kiện | Vị Trí File | Loại | Thuộc Tính Chính (Props) | Mô Tả & Tuân Thủ Thiết Kế Stitch |
|---|---|---|---|---|
| `Button` | `src/components/ui/Button.tsx` | Atom | `variant: 'primary' \| 'auth-submit' \| 'secondary' \| 'ghost'`, `size`, `loading` | Hỗ trợ 2 kiểu nút chủ lực: Nút CTA cam full-pill (`#E5750E`) và Nút Auth submit trắng chữ xanh (`#FFFFFF` + `#1E6FD9`, cao 56px). |
| `Input` | `src/components/ui/Input.tsx` | Atom | `label`, `error`, `leadingIcon`, `isPassword`, `helperText` | Cao 52px, bo góc 12px, nền `#F1F5F9`, viền mảnh chuyển sang `ring-2 ring-[#1E6FD9]` khi focus, có nút bật/tắt xem mật khẩu. |
| `OtpInput` | `src/components/ui/OtpInput.tsx` | Molecule | `length: 6`, `value`, `onChange`, `onComplete` | 6 ô vuông (`w-12 h-12`), chữ 20px Bold, tự động chuyển con trỏ khi gõ hoặc dán chuỗi 6 số từ clipboard. |
| `Badge` | `src/components/ui/Badge.tsx` | Atom | `variant: 'teal' \| 'coral' \| 'success' \| 'warning' \| 'neutral'`, `label` | Dùng cho thẻ thời gian, nhãn địa danh, trạng thái đồng thuận (`#047857`) và biểu quyết đang diễn ra (`#B45309`). |
| `Avatar` / `AvatarGroup` | `src/components/ui/Avatar.tsx` | Molecule | `src`, `name`, `presence: 'online' \| 'idle'`, `size: 'sm' \| 'md' \| 'lg'`, `maxCount` | Avatar tròn viền trắng xếp đè `-space-x-2`, kèm chấm xanh thể hiện thành viên đang online trong chuyến đi. |
| `OmniboxSearch` | `src/features/trip-planner/components/OmniboxSearch.tsx` | Organism | `placeholder`, `onSelectPlace`, `shortcutHint: '⌘K'` | Thanh tìm kiếm địa điểm thông minh, có dropdown gợi ý tự động, tích hợp debounced query gọi Maps Place Autocomplete. |
| `ItineraryPlaceCard` | `src/features/trip-planner/components/ItineraryPlaceCard.tsx` | Organism | `order: number`, `timeRange`, `title`, `snippet`, `image`, `onDrag` | Thẻ địa điểm trắng bo góc 16px, viền `#E2E8F0`, số thứ tự teal, handle kéo thả, và thanh reaction dock nổi phía dưới. |
| `FloatingReactionDock` | `src/features/trip-planner/components/FloatingReactionDock.tsx` | Molecule | `reactions: { emoji, count, userReacted }[]`, `onReact` | Thanh dock hình viên thuốc nổi giữa ranh giới dưới của thẻ (`👍`, `👎`, `❤️`, `😊`), đếm số lượt thả cảm xúc thời gian thực. |
| `SmartDropzone` | `src/features/trip-planner/components/SmartDropzone.tsx` | Organism | `onDropPlace`, `isDraggingOver` | Vùng viền nét đứt màu teal (`2px dashed rgba(20, 184, 166, 0.4)`), nhận kéo thả địa điểm từ timeline vào để mở cuộc biểu quyết nhóm. |
| `VotingComparisonCard` | `src/features/trip-planner/components/VotingComparisonCard.tsx` | Organism | `proposer`, `options: []`, `votesSummary`, `onVote` | Thẻ so sánh các phương án địa điểm/thời gian, thanh % đồng thuận, avatar người bình chọn, và nút "Đồng ý" / "Bỏ qua". |
| `GoogleMapCanvas` | `src/components/maps/GoogleMapCanvas.tsx` | Organism | `places: []`, `selectedPlaceId`, `onPinClick`, `routeLines` | Bản đồ tương tác sử dụng Google Maps JS API, hiển thị các marker đánh số tương ứng với thứ tự trên lịch trình và vẽ đường nối tuyến đi. |
| `NotificationDropdown` | `src/features/notification/components/NotificationDropdown.tsx` | Organism | `notifications: []`, `onMarkRead`, `onOpen` | Hộp thông báo nổi khi bấm vào icon chuông, phân biệt thông báo bình luận, biểu quyết, lời mời và thay đổi lịch trình. |

---

## 5. Đề Xuất Thư Viện Frontend & Giải Trình Kỹ Thuật

| Tên Gói Thư Viện | Phiên Bản Khuyến Nghị | Mục Đích Sử Dụng | Lý Do Lựa Chọn (Giải Trình Kỹ Thuật) |
|---|---|---|---|
| `react-router-dom` | `^7.1.0` | Quản lý định tuyến (Routing) | Thư viện tiêu chuẩn cho SPA, hỗ trợ Layouts lồng nhau (Nested Routes), chuyển trang không tải lại, modal routing qua URL query, và route guards bảo vệ trang đăng nhập. |
| `@tanstack/react-query` | `^5.62.0` | Quản lý Server State & Caching | Cốt lõi cho ứng dụng cộng tác: Quản lý cache server, tự động làm mới khi focus, hỗ trợ **Optimistic Updates** (cập nhật UI tức thì khi kéo thả hoặc biểu quyết trước khi server phản hồi thành công). |
| `axios` | `^1.7.9` | HTTP Client gọi API | Cung cấp Interceptors mạnh mẽ: Tự động gán `Authorization: Bearer <token>`, xử lý lỗi 401 tập trung để tự động làm mới JWT (refresh token rotation) và gửi lại các request đang chờ. |
| `zustand` | `^5.0.2` | Quản lý Client State toàn cục | Siêu nhẹ (< 2kB), không boilerplate, có thể truy cập state bên ngoài component React (rất hữu ích bên trong Axios Interceptors và trình lắng nghe SSE), dùng lưu token và UI state của Canvas. |
| `react-hook-form` | `^7.54.0` | Quản lý biểu mẫu (Forms) | Hiệu năng cao (uncontrolled inputs, không gây re-render cả trang khi gõ phím), dễ dàng tích hợp với validation schema. |
| `zod` | `^3.24.0` | Kiểm thực dữ liệu (Validation) | Định nghĩa schema chặt chẽ bằng TypeScript, kiểm tra tính hợp lệ của email, mật khẩu, độ dài OTP và số tiền theo đúng ràng buộc DTO của Backend. |
| `@hookform/resolvers` | `^3.9.1` | Cầu nối Form & Validation | Kết nối mượt mà giữa `react-hook-form` và `zod`. |
| `@hello-pangea/dnd` | `^17.0.0` | Kéo thả (Drag and Drop) | Bản fork được bảo trì tích cực của `react-beautiful-dnd`, tương thích hoàn toàn React 19, hỗ trợ kéo thả mượt mà cho thẻ lịch trình và thả vào Smart Dropzone, có hỗ trợ trợ năng bàn phím (WCAG). |
| `@googlemaps/js-api-loader` | `^1.16.8` | Tích hợp Google Maps | Thư viện tải bất đồng bộ chính thức từ Google, tải script Maps khi cần, quản lý API key an toàn và tối ưu thời gian tải trang ban đầu. |
| `lucide-react` | `^0.469.0` | Bộ biểu tượng vector SVG | Các icon hệ thống sắc nét, nhẹ, tree-shakeable, bổ trợ hoàn hảo cho Google Material Symbols Outlined. |
| `sonner` | `^1.7.1` | Thông báo nổi (Toaster) | Thư viện toast thông báo hiện đại, thẩm mỹ cao, xếp chồng mượt mà khi nhận sự kiện biểu quyết, lỗi mạng hoặc thao tác thành công. |
| `date-fns` | `^4.1.0` | Xử lý ngày tháng | Hỗ trợ localization tiếng Việt (`vi`), tính toán khoảng thời gian, định dạng ngày bắt đầu - kết thúc của chuyến đi (`dd/MM/yyyy`). |

---

## 6. Yêu Cầu Kỹ Thuật: State, Auth, API, Routing & SSE

### 6.1. Kiến Trúc Quản Lý Trạng Thái (State Management Architecture)
- **Server Cache State (TanStack Query)**:
  - Cache danh sách chuyến đi (`['trips']`), chi tiết chuyến đi (`['trip', tripId]`), danh sách thành viên (`['trip-members', tripId]`), và các cuộc biểu quyết (`['votes', tripId]`).
  - Cấu hình `staleTime: 1000 * 60` (1 phút) cho các trang tĩnh; tự động kích hoạt `queryClient.invalidateQueries` khi nhận sự kiện thời gian thực từ SSE.
- **Global Client State (Zustand)**:
  - `useAuthStore`: Quản lý `accessToken`, `userInfo`, `isAuthenticated`, và hành động `setAuth`, `clearAuth`.
  - `usePlannerStore`: Quản lý tab đang chọn (Ngày 1, Ngày 2...), trạng thái đóng/mở panel bên phải, tab hiện tại của collab dock (`polls` hoặc `map`), và địa điểm đang được focus.

### 6.2. Cơ Chế Xác Thực & Tích Hợp API (Authentication & Interceptors)
- **Hệ thống xác thực đa thiết bị**: Backend ViGo đã có sẵn đầy đủ controller `/auth` hỗ trợ JWT, Refresh Token, và quản lý phiên (`/auth/sessions`).
- **Luồng xử lý Token Interceptor**:
  ```mermaid
  sequenceDiagram
      autonumber
      participant App as React Client
      participant Axios as Axios Interceptor
      participant Server as Spring Boot API (/trips)
      participant Auth as Auth API (/auth/refresh)

      App->>Axios: Gọi API có gắn Bearer Access Token
      Axios->>Server: GET /trips/123
      Server-->>Axios: 401 Unauthorized (Token hết hạn)
      Note over Axios: Tạm dừng các request khác, kích hoạt Refresh Queue
      Axios->>Auth: POST /auth/refresh { refreshToken }
      alt Refresh Thành Công
          Auth-->>Axios: 200 OK { newAccessToken, newRefreshToken }
          Note over Axios: Cập nhật useAuthStore
          Axios->>Server: Gửi lại GET /trips/123 với newAccessToken
          Server-->>App: 200 OK (Trả dữ liệu thành công)
      else Refresh Thất Bại (Phiên hết hạn hoàn toàn)
          Auth-->>Axios: 401 / 403 Forbidden
          Note over Axios: Xóa Token trong Store, chuyển hướng về /login
      end
  ```

### 6.3. Tích Hợp Sự Kiện Thời Gian Thực (Server-Sent Events - SSE)
- Backend phát các sự kiện qua SSE theo định dạng `NotificationType`: `COMMENT_ADDED`, `VOTE_RESULT`, `INVITATION_RECEIVED`, `MEMBER_JOINED`, `ITINERARY_CHANGED`, `EXPENSE_ADDED`.
- Tầng Frontend triển khai module `src/features/notification/api/sseClient.ts` kết nối tới endpoint SSE:
  - Tự động kết nối lại (Exponential Backoff) nếu mất kết nối mạng.
  - Khi nhận event `ITINERARY_CHANGED`: Kích hoạt `queryClient.invalidateQueries({ queryKey: ['trip', currentTripId] })` để cập nhật lại timeline ngay lập tức mà không cần reload trang.
  - Khi nhận event `VOTE_RESULT`: Cập nhật thanh tiến trình % đồng thuận và phát âm thanh/toast thông báo nhẹ.

---

## 7. Phân Loại Tác Vụ: Mock Data vs. Backend API Hoàn Chỉnh

Nhằm đảm bảo tiến độ triển khai frontend liên tục mà không bị nghẽn (block) bởi các module backend đang phát triển, các tác vụ UI được phân định rõ ràng:

### Nhóm A: Kết Nối Trực Tiếp Với Backend Đã Hoàn Thiện (Ready for Real API)
*Các module Backend này đã có Controller, Service, DTO và Test sẵn sàng trong `vigo_BE`:*
1. **Module Xác thực (`/auth`)**:
   - `POST /auth/register`: Đăng ký tài khoản mới.
   - `POST /auth/login`: Đăng nhập lấy access/refresh token.
   - `GET /auth/me`: Lấy thông tin tài khoản hiện tại.
   - `POST /auth/refresh`: Làm mới access token.
   - `GET /auth/sessions`: Danh sách các thiết bị đăng nhập.
   - `DELETE /auth/sessions/{id}` & `POST /auth/logout-all`: Đăng xuất thiết bị từ xa.
   - `POST /auth/logout`: Đăng xuất phiên làm việc hiện tại.
2. **Module Chuyến đi (`/trips`)**:
   - `POST /trips`: Tạo chuyến đi mới (Tên, điểm đến, ngày bắt đầu/kết thúc, ngân sách dự tính).
   - `GET /trips`: Lấy danh sách chuyến đi phân trang (`Pageable`).
   - `GET /trips/{id}`: Lấy chi tiết chuyến đi.
   - `PATCH /trips/{id}`: Cập nhật thông tin chuyến đi.
   - `DELETE /trips/{id}`: Xóa chuyến đi.
3. **Module Thành viên & Lời mời (`/trips/{id}/members`, `/invitations`)**:
   - `GET /trips/{id}/members`: Xem danh sách thành viên và vai trò (`ORGANIZER`, `MEMBER`, `VIEWER`).
   - `PATCH /trips/{id}/members/{userId}/role`: Cập nhật quyền thành viên.
   - `DELETE /trips/{id}/members/{userId}`: Xóa thành viên khỏi chuyến đi.
   - `DELETE /trips/{id}/members/me`: Thành viên tự rời chuyến đi.
   - `POST /trips/{id}/invitations`: Tạo link/mã mời tham gia chuyến đi.
   - `GET /trips/{id}/invitations`: Xem danh sách lời mời đã gửi.

### Nhóm B: Sử Dụng Tầng Mock Data / Dịch Vụ Giả Lập Trước (Mock Service Ready)
*Các module này Backend mới chỉ có cấu trúc Model MongoDB trong `modules/`, chưa mở Controller endpoint hoặc Model đang là placeholder:*
1. **Module Lịch trình chi tiết (Itinerary Items)**:
   - Các API thêm địa điểm, cập nhật mốc giờ (`startTime`, `endTime`), sắp xếp lại thứ tự (`order`), và xóa địa điểm.
   - *Giải pháp Mock*: Sử dụng local state kết hợp `mockItinerary.ts` để hoàn thiện 100% trải nghiệm kéo thả trên Canvas.
2. **Module Biểu quyết & Bình luận (Interaction - Voting)**:
   - Các API mở cuộc bình chọn (`POST /votes`), bỏ phiếu (`POST /votes/{id}/ballots`), và đóng biểu quyết.
   - *Giải pháp Mock*: Tạo `mockVotingStore` mô phỏng việc vote tăng % đồng thuận và chuyển địa điểm từ Smart Dropzone vào lịch trình.
3. **Module Quản lý chi tiêu & Quyết toán (Finance)**:
   - API ghi nhận chi tiêu (`Expense`), tính toán chia tiền đều/tự chọn, và tạo giao dịch thanh toán nợ (`Settlement`).
   - *Giải pháp Mock*: Sử dụng bộ mock tính toán nợ chuẩn xác để xây dựng giao diện hoàn chỉnh.
4. **Module Album ảnh chuyến đi (Photo Album)**:
   - Tải ảnh và xem bộ sưu tập ảnh chung.
   - *Giải pháp Mock*: Giả lập tải ảnh bằng `URL.createObjectURL` và danh sách ảnh Unsplash du lịch chất lượng cao.
5. **Module Lịch trình mẫu (Itinerary Templates)**:
   - Xem chi tiết và nhân bản mẫu lịch trình từ cộng đồng.
   - *Giải pháp Mock*: Sử dụng tệp JSON danh sách mẫu du lịch Việt Nam (Đà Nẵng - Hội An, Hà Giang, Phú Quốc).

---

## 8. Kế Hoạch Triển Khai Theo Giai Đoạn (Phased Implementation Plan)

```mermaid
flowchart TD
    P0["Giai Đoạn 0: Nền Tảng Kiến Trúc & Design System Tokens"] --> P1["Giai Đoạn 1: Xác Thực, Đăng Nhập & Quản Lý Phiên"]
    P1 --> P2["Giai Đoạn 2: Landing Page & Dashboard Người Dùng"]
    P2 --> P3["Giai Đoạn 3: Quản Lý Chuyến Đi, Lời Mời & Thành Viên"]
    P3 --> P4["Giai Đoạn 4: Canvas Cộng Tác 3 Cột & Timeline Lịch Trình"]
    P4 --> P5["Giai Đoạn 5: Biểu Quyết Mốc Giờ, Smart Dropzone & Cảm Xúc"]
    P4 --> P6["Giai Đoạn 6: Bản Đồ Tương Tác Google Maps"]
    P5 --> P7["Giai Đoạn 7: Chia Sẻ Chi Phí & Quyết Toán (Finance)"]
    P5 --> P8["Giai Đoạn 8: Album Ảnh & Mẫu Lịch Trình Quản Trị"]
    P7 --> P9["Giai Đoạn 9: SSE Thời Gian Thực & Đồng Bộ Đa Thiết Bị"]
    P8 --> P9
    P6 --> P9
    P9 --> P10["Giai Đoạn 10: Tối Ưu Hóa Trợ Năng (WCAG), Build & Triển Khai Vercel"]
```

---

## 9. Chi Tiết Từng Giai Đoạn: Nhiệm Vụ, Tiêu Chí Nghiệm Thu & Các Bước Kiểm Thử

### Giai Đoạn 0: Nền Tảng Kiến Trúc & Cài Đặt Design System Tokens
- **Mục tiêu**: Chuẩn bị đầy đủ thư viện cốt lõi, alias đường dẫn, bảng biến CSS tokens theo `DESIGN.md`, và cấu hình Light Mode.
- **Phụ thuộc Backend**: Không.

#### Nhiệm vụ chi tiết:
- **Task 0.1**: Cấu hình Path Aliases và Biến môi trường
  - Bổ sung alias `@/*` vào `vite.config.ts` và `tsconfig.app.json`.
  - Tạo `src/config/env.ts` và `.env.example` với `VITE_API_BASE_URL` và `VITE_GOOGLE_MAPS_KEY`.
- **Task 0.2**: Chuẩn hóa Design Tokens & Typography theo DESIGN.md
  - Import phông chữ `Plus Jakarta Sans` và Google Material Symbols Outlined trong `index.html`.
  - Cập nhật `src/index.css` chuyển sang `color-scheme: light;`, nền `#F8FAFC`, và định nghĩa biến màu semantic: `brand-teal` (`#0D9488`), `cta-orange` (`#E5750E`), `secondary-coral` (`#FF6B4A`), `border-subtle` (`#E2E8F0`).
- **Task 0.3**: Cài đặt & Cấu hình Thư viện Cốt lõi
  - Cài đặt `react-router-dom`, `@tanstack/react-query`, `axios`, `zustand`, `lucide-react`, `sonner`, `date-fns`.
  - Xây dựng `src/lib/axiosClient.ts`, `src/lib/queryClient.ts`, và `src/app/providers/`.
- **Task 0.4**: Xây dựng Bộ Linh Kiện UI Cơ Bản (Atoms)
  - Hoàn thiện `Button.tsx` (hỗ trợ nút CTA Cam `#E5750E` và nút Auth Trắng `#FFFFFF`).
  - Hoàn thiện `Input.tsx` (cao 52px, nền `#F1F5F9`, toggle mật khẩu) và `Badge.tsx`.
- **Tiêu chí nghiệm thu (Acceptance Criteria)**:
  1. Lệnh `npm run build` chạy thành công không có lỗi TypeScript.
  2. Font chữ hiển thị đúng `Plus Jakarta Sans`, các class màu và biến CSS hoạt động chuẩn xác.
  3. `Button` và `Input` render đúng thông số pixel theo `DESIGN.md`.
- **Các bước kiểm thử (Verification Steps)**:
  1. Kiểm tra trên Storybook/Trang demo nội bộ: Render thử 2 loại nút bấm và input field.
  2. So khớp màu sắc bằng công cụ Inspect trình duyệt: Màu viền phải là `#E2E8F0`, màu nền là `#F8FAFC`.

---

### Giai Đoạn 1: Xác Thực, Đăng Nhập & Quản Lý Phiên (Auth Module)
- **Mục tiêu**: Hiện thực hóa trọn vẹn luồng đăng nhập, đăng ký, quên mật khẩu (3 bước) và quản lý phiên đa thiết bị kết nối trực tiếp với backend `vigo_BE`.
- **Phụ thuộc Backend**: Đã sẵn sàng 100% (`AuthController.java`).

#### Nhiệm vụ chi tiết:
- **Task 1.1**: Tầng Dịch Vụ API Xác Thực (`src/features/auth/api/authApi.ts`)
  - Viết các hàm API: `login`, `register`, `getMe`, `refresh`, `getSessions`, `logoutDevice`, `logoutAll`.
  - Tích hợp Refresh Token queue trong Axios Interceptor.
- **Task 1.2**: Modal Đăng Nhập (`LoginModal.tsx` — Stitch `ed3d9957...`)
  - Giao diện modal căn giữa, bo góc 24px, đổ bóng Level 3.
  - Các nút mạng xã hội (Google, Facebook, Apple).
  - Form email & password với Zod validation, nút đăng nhập nền trắng chữ xanh `#1E6FD9`.
- **Task 1.3**: Modal Đăng Ký (`RegisterModal.tsx` — Stitch `d309ddd1...`)
  - Form nhập Họ tên, email, mật khẩu và checkbox đồng ý điều khoản.
  - Gọi API `POST /auth/register` và tự động hiển thị thông báo thành công.
- **Task 1.4**: Wizard Quên Mật Khẩu 3 Bước (Stitch `e0ba8a1b...`, `6df6ac38...`, `77a1874f...`)
  - Thanh tiến trình 3 vạch tương ứng 3 bước.
  - Bước 1: Nhập email nhận OTP.
  - Bước 2: Nhập OTP 6 ô (`OtpInput`), mật khẩu mới kèm checklist độ mạnh mật khẩu.
  - Bước 3: Card thông báo đổi mật khẩu thành công với biểu tượng tích xanh.
- **Task 1.5**: Trang Quản Lý Phiên Đăng Nhập (`SessionManagement.tsx`)
  - Danh sách thiết bị kết nối từ `GET /auth/sessions`, gắn nhãn "Thiết bị hiện tại", nút đăng xuất từ xa.
- **Tiêu chí nghiệm thu (Acceptance Criteria)**:
  1. Đăng ký tài khoản mới thành công qua `POST /auth/register`.
  2. Đăng nhập qua email/mật khẩu nhận đúng JWT, lưu vào `useAuthStore` và chuyển hướng đến `/home`.
  3. Khi Access Token hết hạn, Axios Interceptor tự động gọi `/auth/refresh` mà không làm gián đoạn người dùng.
  4. Đổi mật khẩu qua wizard 3 bước hoạt động mượt mà.
- **Các bước kiểm thử (Verification Steps)**:
  1. Sử dụng tài khoản thử nghiệm gọi đăng nhập, kiểm tra localStorage/memory xem token có được lưu.
  2. Gọi thử một API được bảo vệ, chỉnh sửa access token giả hết hạn trong bộ nhớ để quan sát luồng refresh tự động.

---

### Giai Đoạn 2: Landing Page & Dashboard Người Dùng (Marketing & Discovery)
- **Mục tiêu**: Xây dựng trang đích tiếp thị công khai và bảng điều khiển trung tâm cho người dùng đã đăng nhập.
- **Phụ thuộc Backend**: `GET /trips` (phân trang) từ `TripController.java`.

#### Nhiệm vụ chi tiết:
- **Task 2.1**: Trang Marketing Landing Page (Stitch `0a649af9...` — ViGo)
  - Navbar công khai: Logo ViGo, menu điều hướng, nút Đăng nhập / Đăng ký.
  - Hero Section: Tiêu đề lớn (`display-hero`), nút CTA Cam `#E5750E` ("Bắt đầu chuyến đi ngay"), ảnh chụp màn hình ứng dụng tương tác.
  - Các phần: Lợi ích chính, ma trận tính năng, đánh giá khách hàng (social proof), danh mục điểm đến và footer.
- **Task 2.2**: Layout Đăng Nhập Với Header Hệ Thống (`AppHeaderLayout.tsx`)
  - Header nổi (frosted header `backdrop-blur-md`): Logo ViGo, Omnibox tìm kiếm chung (`⌘K`), nút tạo chuyến đi nhanh, icon chuông thông báo, avatar profile.
- **Task 2.3**: Dashboard Người Dùng (Stitch `58c1f6a1...`)
  - Split banner chào mừng bất đối xứng.
  - Bản đồ thế giới hộ chiếu (World passport visual).
  - Mục "Chuyến đi của bạn": Render danh sách trip gọi từ `GET /trips`. Hiển thị thẻ chuyến đi (`TripCard`) gồm ảnh bìa, ngày đi, số thành viên.
  - Mục "Cộng đồng đề xuất": Lưới thẻ các lịch trình du lịch mẫu tại Việt Nam.
- **Tiêu chí nghiệm thu (Acceptance Criteria)**:
  1. Trang Landing Page hiển thị chuẩn tiếng Việt với thương hiệu ViGo, responsive từ mobile đến desktop.
  2. Người dùng đã đăng nhập truy cập `/` được chuyển thẳng vào `/home`.
  3. Dashboard tải và hiển thị chính xác danh sách các chuyến đi thực tế của user từ backend.
- **Các bước kiểm thử (Verification Steps)**:
  1. Test responsive màn hình 390px, 768px, 1280px, 1920px.
  2. Kiểm tra trạng thái Skeleton Loading khi dữ liệu chuyến đi đang được nạp.

---

### Giai Đoạn 3: Quản Lý Chuyến Đi, Lời Mời & Thành Viên (Trip & Member Module)
- **Mục tiêu**: Xây dựng luồng tạo chuyến đi mới, chia sẻ link mời tham gia, và quản lý danh sách/phân quyền thành viên.
- **Phụ thuộc Backend**: Đã sẵn sàng 100% (`TripController`, `TripInvitationController`, `TripMemberController`).

#### Nhiệm vụ chi tiết:
- **Task 3.1**: Modal Tạo Chuyến Đi Mới (`CreateTripModal.tsx`)
  - Form nhập: Tên chuyến đi, Điểm đến, Khoảng ngày (`startDate` - `endDate`), Ngân sách ước tính (`estimatedBudget`).
  - Gọi API `POST /trips`, khi thành công tự động chuyển hướng vào màn hình Planner (`/trips/:tripId`).
- **Task 3.2**: Thẻ Lời Mời Tham Gia Chuyến Đi (Stitch `9a5be837...` & `a261ada0...`)
  - Giao diện thẻ lời mời desktop và mobile: Ảnh đại diện người mời có huy hiệu xác minh, ảnh bìa chuyến đi, các chip địa danh (Cầu Vàng, Hội An, Sơn Trà...), avatar nhóm bạn.
  - Nút CTA Cam "Tham gia chuyến đi" (`#E5750E`): Gọi API chấp nhận lời mời và đưa thành viên vào nhóm.
- **Task 3.3**: Quản Lý Thành Viên & Phân Quyền (`TripMembersModal.tsx`)
  - Modal danh sách thành viên: Hiển thị tên, email, ngày tham gia và vai trò hiện tại.
  - Phân quyền: Dropdown cho phép Organizer đổi quyền (`ORGANIZER`, `MEMBER`, `VIEWER`) gọi `PATCH /trips/{id}/members/{userId}/role`.
  - Xóa thành viên hoặc Tự rời chuyến đi (`DELETE /trips/{id}/members/me`).
- **Tiêu chí nghiệm thu (Acceptance Criteria)**:
  1. Tạo chuyến đi mới thành công và chuyển hướng chính xác đến ID chuyến đi.
  2. Người khác mở link `/invitations/:code` nhìn thấy đúng thông tin chuyến đi và người mời.
  3. Phân quyền và xóa thành viên cập nhật tức thì trên giao diện.
- **Các bước kiểm thử (Verification Steps)**:
  1. Dùng 2 trình duyệt/tài khoản khác nhau: Tài khoản 1 tạo chuyến đi và tạo link mời; Tài khoản 2 truy cập link mời và bấm tham gia.
  2. Kiểm tra danh sách thành viên của Tài khoản 1 xem Tài khoản 2 đã xuất hiện hay chưa.

---

### Giai Đoạn 4: Canvas Cộng Tác 3 Cột & Timeline Lịch Trình (Trip Planner Canvas)
- **Mục tiêu**: Xây dựng không gian làm việc chính 3 cột theo chuẩn desktop của Stitch (`3a086187...`), hỗ trợ duyệt ngày và hiển thị lịch trình.
- **Phụ thuộc Backend**: Thông tin chuyến đi từ `GET /trips/{id}`; lịch trình ngày sử dụng Mock Data kết hợp cấu trúc `ItineraryDay` / `ItineraryItem`.

#### Nhiệm vụ chi tiết:
- **Task 4.1**: Kiến Trúc Layout 3 Cột (`TripCanvasLayout.tsx`)
  - Cột trái (`w-56` / 224px): Tiêu đề chuyến đi, bộ chọn ngày (Ngày 1, Ngày 2...), widget tóm tắt ngân sách, nút mời bạn bè.
  - Cột giữa (`col-span-7`): Stream lịch trình cuộn độc lập, thanh Omnibox tìm kiếm địa điểm, carousel gợi ý hoạt động.
  - Cột phải (`col-span-5`): Dock cộng tác dính (sticky) với Segmented Control chuyển đổi giữa tab "Thảo luận" và "Bản đồ".
- **Task 4.2**: Thành Phần Thẻ Địa Điểm Lịch Trình (`ItineraryPlaceCard.tsx`)
  - Card màu trắng bo góc 16px, viền `#E2E8F0`, số thứ tự màu teal (`#0D9488`).
  - Hiển thị chip khung giờ (`08:30 - 10:00`), tên địa điểm, đoạn trích tóm tắt, ảnh thumbnail và tay nắm kéo thả (drag handle).
  - Tích hợp thanh `FloatingReactionDock` nổi ở cạnh đáy thẻ (`👍`, `👎`, `❤️`).
- **Task 4.3**: Tích Hợp Kéo Thả Sắp Xếp Lịch Trình (`@hello-pangea/dnd`)
  - Kéo thả sắp xếp lại thứ tự các địa điểm trong cùng một ngày.
  - Di chuyển địa điểm giữa các ngày khác nhau với hiệu ứng chuyển động mượt mà.
- **Task 4.4**: Thanh Tìm Kiếm Địa Điểm Toàn Cầu (`OmniboxSearch.tsx`)
  - Inset icon tìm kiếm, phím tắt `⌘K`, tích hợp tìm kiếm địa điểm du lịch kèm thumbnail xem trước.
- **Tiêu chí nghiệm thu (Acceptance Criteria)**:
  1. Layout 3 cột cuộn độc lập mượt mà ở màn hình $\ge 1280px$.
  2. Kéo thả thẻ địa điểm thay đổi vị trí tức thì, không bị giật lag khung hình.
  3. Thả cảm xúc emoji hiển thị số lượng đếm phản hồi ngay lập tức.
- **Các bước kiểm thử (Verification Steps)**:
  1. Thao tác kéo thẻ thứ 3 lên vị trí số 1, kiểm tra số thứ tự (Pin số) tự động cập nhật lại từ 1 đến N.
  2. Bấm vào các tab Ngày 1, Ngày 2 trên cột trái, danh sách lịch trình cột giữa lọc chính xác theo ngày tương ứng.

---

### Giai Đoạn 5: Biểu Quyết Mốc Giờ, Smart Dropzone & Phản Hồi Nhóm (Voting & Collab)
- **Mục tiêu**: Xây dựng luồng cộng tác ra quyết định dân chủ: kéo địa điểm vào Smart Dropzone, tạo thẻ biểu quyết so sánh và chốt phương án vào lịch trình.
- **Phụ thuộc Backend**: Mock Voting Store (chuẩn bị hợp đồng DTO khớp `Vote.java` và `VoteOption.java`).

#### Nhiệm vụ chi tiết:
- **Task 5.1**: Vùng Thả Thông Minh (`SmartDropzone.tsx`)
  - Viền nét đứt màu teal `2px dashed rgba(20, 184, 166, 0.4)` trên nền mờ `rgba(240, 253, 250, 0.4)`.
  - Icon đám mây/tải lên, dòng chữ hướng dẫn "Kéo địa điểm đề xuất vào đây để biểu quyết".
  - Hiệu ứng đổi màu viền khi đang kéo rê đối tượng qua vùng thả.
- **Task 5.2**: Thẻ So Sánh Bình Chọn (`VotingComparisonCard.tsx`)
  - Thẻ hiển thị từ 1 đến 3 ứng viên địa điểm/mốc giờ.
  - Avatar người đề xuất, đồng hồ đếm ngược hạn chót, thanh phần trăm đồng thuận (`75% Đồng ý`).
  - Avatar stack các thành viên đã tham gia bỏ phiếu.
  - Cặp nút hành động: "Đồng ý" (nền xanh lá `#059669`) và "Bỏ qua" (nền slate-100).
- **Task 5.3**: Chức Năng Chốt Đồng Thuận Vào Lịch Trình
  - Khi tỷ lệ đồng ý đạt ngưỡng quy định (Consensus Reached), nút CTA Cam "Chuyển vào lịch trình" sáng lên.
  - Nhấn nút sẽ tự động tạo một thẻ địa điểm mới trong timeline ngày của cột giữa.
- **Tiêu chí nghiệm thu (Acceptance Criteria)**:
  1. Kéo một địa điểm từ carousel hoặc ô tìm kiếm thả vào Smart Dropzone sẽ sinh ra một thẻ bình chọn mới ở cột phải.
  2. Bấm "Đồng ý" lập tức cập nhật thanh tỷ lệ % và thêm avatar của user vào danh sách người vote.
  3. Chuyển phương án thắng cuộc vào lịch trình thành công.
- **Các bước kiểm thử (Verification Steps)**:
  1. Giả lập 3 lượt vote của các thành viên khác nhau, kiểm tra thanh % hiển thị chính xác tỷ lệ toán học.
  2. Bấm nút chốt lịch trình, xác minh thẻ mới xuất hiện ở cột giữa đúng khung giờ.

---

### Giai Đoạn 6: Bản Đồ Tương Tác Google Maps (Interactive Map Canvas)
- **Mục tiêu**: Tích hợp Google Maps vào tab "Bản đồ" của cột phải, hiển thị trực quan các điểm đến và lộ trình di chuyển.
- **Phụ thuộc Backend**: `placeId` và tọa độ trong dữ liệu địa điểm; Google Maps JavaScript API Key.

#### Nhiệm vụ chi tiết:
- **Task 6.1**: Cấu Hình Trình Tải Bản Đồ Bất Đồng Bộ (`@googlemaps/js-api-loader`)
  - Khởi tạo Google Maps SDK trong `src/components/maps/GoogleMapCanvas.tsx`.
  - Thiết lập theme bản đồ tối giản, tinh tế, ẩn các POI gây rối mắt, tập trung vào lộ trình du lịch.
- **Task 6.2**: Đồng Bộ Marker Đánh Số Với Timeline
  - Tạo Custom Marker trên bản đồ có hình ghim Teal `#0D9488` đánh số thứ tự (1, 2, 3...) khớp 100% với số thứ tự của thẻ lịch trình ở cột giữa.
  - Khi click vào marker trên bản đồ, cột giữa tự động cuộn (smooth scroll) tới thẻ tương ứng.
- **Task 6.3**: Vẽ Tuyến Đường Nối (Polyline / Directions)
  - Vẽ đường nét đứt hoặc nét liền nối các điểm trong ngày, tính toán khoảng cách và thời gian di chuyển dự kiến giữa 2 điểm liên tiếp.
- **Tiêu chí nghiệm thu (Acceptance Criteria)**:
  1. Bản đồ tải nhanh chóng, tự động điều chỉnh tầm nhìn (auto-fit bounds) bao trọn toàn bộ các điểm trong ngày.
  2. Chuyển tab ngày ở cột trái sẽ làm mới các điểm pin trên bản đồ theo ngày đó.
- **Các bước kiểm thử (Verification Steps)**:
  1. Thêm một địa điểm mới ở Đà Nẵng, kiểm tra marker tương ứng xuất hiện ngay trên bản đồ.
  2. Click vào marker trên bản đồ, thẻ địa điểm ở cột giữa phải có hiệu ứng viền sáng (highlight).

---

### Giai Đoạn 7: Chia Sẻ Chi Phí & Quyết Toán (Finance Module — Giải Quyết Gap)
- **Mục tiêu**: Bổ sung phân hệ quản lý chi tiêu nhóm, hỗ trợ chia tiền đều hoặc tùy biến, và theo dõi thanh toán công nợ theo cấu trúc `Expense` & `Settlement` của Backend.
- **Phụ thuộc Backend**: Tầng Mock Finance Service (chuẩn bị sẵn để cắm API khi backend mở Controller).

#### Nhiệm vụ chi tiết:
- **Task 7.1**: Giao Diện Danh Sách Chi Tiêu & Widget Ngân Sách
  - Mở rộng card "Ngân sách" ở sidebar cột trái thành bảng điều khiển: Tổng chi, ngân sách còn lại, chi tiêu cá nhân.
  - Danh sách chi tiêu: Hiển thị tên khoản chi, người thanh toán, số tiền định dạng VNĐ, ngày tạo.
- **Task 7.2**: Modal Thêm Chi Tiêu Mới (`AddExpenseModal.tsx`)
  - Nhập mô tả, số tiền, người trả tiền (payer), và phương thức chia: Chia đều (`EQUAL`) hoặc Tự nhập (`CUSTOM`).
  - Danh sách tích chọn các thành viên tham gia vào khoản chi này.
- **Task 7.3**: Bảng Tính Quyết Toán Công Nợ (`SettlementBoard.tsx`)
  - Thuật toán tự động tính toán bù trừ tối giản nợ (Debt Simplification): Ai nợ ai bao nhiêu tiền.
  - Nút "Xác nhận đã thanh toán": Đổi trạng thái từ `PENDING_CONFIRMATION` sang `CONFIRMED`.
- **Tiêu chí nghiệm thu (Acceptance Criteria)**:
  1. Nhập một khoản chi 900.000 VNĐ cho 3 người, hệ thống tự chia mỗi người 300.000 VNĐ chuẩn xác.
  2. Bảng quyết toán hiển thị rõ ràng số tiền từng thành viên cần trả hoặc nhận lại.
- **Các bước kiểm thử (Verification Steps)**:
  1. Thêm 3 khoản chi với các người trả khác nhau, kiểm tra kết quả tính nợ bù trừ có chính xác về mặt số học.
  2. Bấm xác nhận thanh toán, trạng thái thẻ chuyển sang màu xanh `CONFIRMED`.

---

### Giai Đoạn 8: Album Ảnh & Mẫu Lịch Trình Quản Trị (Photos & Templates — Giải Quyết Gap)
- **Mục tiêu**: Xây dựng kho lưu trữ ảnh kỷ niệm chung cho chuyến đi và giao diện xem chi tiết lịch trình mẫu do quản trị viên tuyển chọn.
- **Phụ thuộc Backend**: Mock Photo & Template Store (chuẩn bị hợp đồng cho `TripPhoto` & `ItineraryTemplate`).

#### Nhiệm vụ chi tiết:
- **Task 8.1**: Album Ảnh Chuyến Đi (`TripPhotoGallery.tsx`)
  - Lưới ảnh đa kích thước (Masonry Grid), hiển thị ảnh người đăng tải và thời gian.
  - Khu vực tải ảnh lên: Kéo thả file ảnh, xem trước ảnh thumbnail trước khi lưu.
  - Xem ảnh phóng to (Lightbox Modal) với điều hướng ảnh tiếp theo / ảnh trước.
- **Task 8.2**: Chi Tiết Lịch Trình Mẫu Quản Trị Viên (`TemplateDetailModal.tsx`)
  - Xem trước toàn bộ lộ trình ngày, địa điểm gợi ý của các mẫu du lịch nổi tiếng (Đà Nẵng, Phú Quốc, Sa Pa...).
  - Nút "Sử dụng mẫu này": Sao chép toàn bộ các ngày và địa điểm của mẫu vào chuyến đi mới của người dùng.
- **Tiêu chí nghiệm thu (Acceptance Criteria)**:
  1. Tải ảnh lên thành công, hiển thị sắc nét trên album nhóm.
  2. Người dùng có thể duyệt qua lịch trình mẫu và nhân bản thành công vào tài khoản của mình.
- **Các bước kiểm thử (Verification Steps)**:
  1. Kéo thả 3 file ảnh JPEG/PNG vào uploader, xác minh cả 3 ảnh hiển thị trong lưới.
  2. Bấm "Sử dụng mẫu này" từ một template mẫu, kiểm tra chuyến đi mới được tạo với đầy đủ các hoạt động.

---

### Giai Đoạn 9: Sự Kiện Thời Gian Thực (SSE) & Cài Đặt Đa Thiết Bị (Real-time & Sync)
- **Mục tiêu**: Tích hợp luồng Server-Sent Events để cập nhật ứng dụng tức thì khi có thành viên khác thao tác và hoàn thiện trang cài đặt thiết bị.
- **Phụ thuộc Backend**: Hạ tầng SSE backend và API `/auth/sessions`.

#### Nhiệm vụ chi tiết:
- **Task 9.1**: Kết Nối & Quản Lý Luồng SSE (`useSSE.ts`)
  - Mở kênh lắng nghe sự kiện từ `/notifications/stream`.
  - Tự động gắn token xác thực và tự kết nối lại nếu rớt mạng.
  - Xử lý các loại event: `COMMENT_ADDED`, `VOTE_RESULT`, `MEMBER_JOINED`, `ITINERARY_CHANGED`.
- **Task 9.2**: Dropdown Thông Báo Header (`NotificationDropdown.tsx`)
  - Icon chuông có chấm đỏ hiển thị số lượng chưa đọc.
  - Bấm mở danh sách thông báo: Thời gian tương đối ("5 phút trước"), avatar người tạo hành động, đánh dấu đã đọc.
- **Task 9.3**: Đồng Bộ Đa Thiết Bị (Multi-Device Active Sync)
  - Khi người dùng đăng xuất ở một thiết bị khác qua `DELETE /auth/sessions/{id}` hoặc `POST /auth/logout-all`, thiết bị bị đăng xuất tự động nhận thông báo và đưa về trang đăng nhập.
- **Tiêu chí nghiệm thu (Acceptance Criteria)**:
  1. Khi một thành viên vote ở máy A, máy B tự động nhảy số vote trên thẻ mà không cần F5.
  2. Thông báo mới xuất hiện tức thì kèm toast pop-up ở góc phải màn hình.
- **Các bước kiểm thử (Verification Steps)**:
  1. Mở 2 tab trình duyệt cạnh nhau với 2 tài khoản cùng trong 1 chuyến đi, thao tác ở tab 1 và quan sát phản ứng tức thời ở tab 2.

---

### Giai Đoạn 10: Tối Ưu Hóa Trợ Năng (WCAG), Build & Triển Khai Vercel
- **Mục tiêu**: Đảm bảo tiêu chuẩn chất lượng Web Interface Guidelines, tối ưu hóa điểm số Lighthouse, và thiết lập triển khai tự động lên Vercel.
- **Phụ thuộc Backend**: Không.

#### Nhiệm vụ chi tiết:
- **Task 10.1**: Kiểm Tra & Chuẩn Hóa Trợ Năng (Accessibility & WCAG 2.1 AA)
  - Áp dụng kỹ năng `web-design-guidelines`: Kiểm tra độ tương phản màu chữ (Contrast ratio $\ge 4.5:1$).
  - Đảm bảo toàn bộ icon buttons có `aria-label`, các input có nhãn liên kết `htmlFor`/`id`.
  - Hỗ trợ điều hướng bằng phím Tab và phím Escape để đóng modal.
- **Task 10.2**: Tối Ưu Hóa Hiệu Năng & Code Splitting
  - Sử dụng `React.lazy` và `Suspense` cho các trang route chính (`TripPlannerPage`, `DashboardPage`, `LandingPage`).
  - Tối ưu hóa kích thước bundle, nén ảnh SVG/WebP.
- **Task 10.3**: Cấu Hình Triển Khai Vercel (`vercel.json`)
  - Viết tệp cấu hình `vercel.json` định tuyến SPA (chuyển mọi request về `index.html`).
  - Thiết lập Environment Variables an toàn trên Vercel Dashboard.
- **Tiêu chí nghiệm thu (Acceptance Criteria)**:
  1. Lệnh `npm run build` xuất thư mục `dist/` sạch sẽ, không có cảnh báo nghiêm trọng.
  2. Điểm số Google Lighthouse: Performance $\ge 90$, Accessibility $\ge 95$, Best Practices $\ge 95$.
  3. Deploy thành công lên production Vercel với URL tùy biến.
- **Các bước kiểm thử (Verification Steps)**:
  1. Chạy Lighthouse Audit trên bản build preview.
  2. Thử truy cập trực tiếp vào các đường dẫn sâu như `/trips/abc-123` trên Vercel để đảm bảo không bị lỗi 404.

---

## 10. Điểm Bắt Đầu Khuyến Nghị (Recommended Starting Point)

Để tiến hành triển khai một cách vững chắc nhất, Senior Frontend Architect đề xuất bắt đầu ngay với **Giai Đoạn 0 (Foundation & Tokens)** và nối tiếp với **Giai Đoạn 1 (Authentication Module)**:

1. **Bước 1**: Cấu hình Path Alias `@/` trong `vite.config.ts` và `tsconfig.app.json`.
2. **Bước 2**: Chuẩn hóa `src/index.css` với bảng màu tokens của `DESIGN.md` và cài đặt các dependencies nền tảng (`react-router-dom`, `@tanstack/react-query`, `axios`, `zustand`, `lucide-react`, `sonner`, `date-fns`).
3. **Bước 3**: Xây dựng 2 component nguyên tử cốt lõi đầu tiên:
   - `Button.tsx`: Đảm bảo đúng 2 chuẩn nút (Nút Cam `#E5750E` cho CTA chung và Nút Trắng `#FFFFFF` chữ xanh `#1E6FD9` cho Auth Modals).
   - `Input.tsx`: Cao 52px, nền `#F1F5F9`, bo góc 12px.
4. **Bước 4**: Kết nối API xác thực với Backend `vigo_BE` đã chạy sẵn để hoàn thiện ngay luồng Đăng nhập & Đăng ký thật.

---
*Tài liệu này đã sẵn sàng trình phê duyệt. Toàn bộ mã nguồn dự án hiện được giữ nguyên trạng theo đúng ràng buộc kiến trúc.*

