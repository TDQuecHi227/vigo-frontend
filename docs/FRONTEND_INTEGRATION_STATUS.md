# Frontend tích hợp backend — bàn giao 17/11/2026

Frontend đã triển khai theo [kế hoạch được duyệt](./FRONTEND_BACKEND_INTEGRATION_PLAN.md). Trang `/trips/:tripId` hiện là không gian làm việc thực tế thay cho các thẻ giới thiệu chức năng. Các module mới gọi API backend; dữ liệu trong `tests/` chỉ phục vụ kiểm thử.

## 1. Những phần đã triển khai

| Phần | Kết quả trên frontend | Điều kiện nghiệm thu với server |
| --- | --- | --- |
| Phiên đăng nhập | Khôi phục phiên, refresh chung REST/SSE, đồng bộ Zustand/storage, loại bỏ response của phiên cũ | Backend auth đang chạy |
| Canvas | Desktop ba cột; tablet hai cột và drawer ngày; mobile chuyển Lịch trình / Thảo luận / Bản đồ | Cần kiểm tra trực quan trên trình duyệt |
| Lịch trình | Đọc ngày/hoạt động; tạo/sửa tên, giờ, ghi chú; xử lý version conflict | API Trip/Itinerary và DB sẵn sàng |
| Thông tin Trip | Sửa tên, điểm đến, ngày và ngân sách dự kiến theo collaborationVersion | Backend kiểm tra ngày/hoạt động và version |
| Địa điểm | Chọn khu vực, tìm kiếm có debounce/cancellation, phân trang, resolve internal ID, attribution | Cấu hình Geoapify phía backend |
| Bản đồ | Google Maps, ghim đánh số theo thứ tự hoạt động, chọn ghim để về timeline; danh sách và mapUri khi bản đồ không khả dụng | Maps JavaScript API và key hợp lệ |
| Thành viên | Danh sách, Organizer đổi quyền/xóa thành viên; Member/Viewer rời Trip | Hook membership ở backend cần nối đủ cho Vote/SSE |
| Chia sẻ | Tạo/liệt kê lời mời thật, sao chép URL server trả về, hiển thị trạng thái gửi email | Chưa có endpoint public nhận lời mời |
| Bình chọn | Đề xuất, bầu/rút phiếu, đóng/hủy, đổi hạn, mở lại, vòng phụ, chốt và mở chu kỳ chọn lại | Các adapter Interaction bên dưới |
| Bình luận | Phân trang, gửi, sửa của chính membership, xóa theo quyền và version | Các adapter Interaction bên dưới |
| SSE | Bearer qua fetch streaming, READY + snapshot, invalidation, reconnect/backoff, hủy khi rời trang/đổi phiên | Backend phát đủ sự kiện từ writer thực tế |

## 2. Đọc code theo luồng

### Mở một chuyến đi

```text
src/app/routes.tsx
  → ProtectedRoute.tsx (đợi khôi phục phiên rồi kiểm tra đăng nhập)
  → features/trip/pages/TripDetailPage.tsx (đọc tripId, reset theo route)
  → features/trip-planner/pages/TripPlannerPage.tsx
      → useTripById / useTripMembers → tripApi → axiosClient
      → useItinerary → itineraryApi → axiosClient
      → useTripEvents → tripEventsClient → fetch stream
      → TripCanvasLayout + PlannerHeader + PlannerSidebar + DayTimeline
```

Header planner thay header dashboard tại route Trip. `TripPlannerPage` giữ lựa chọn ngày, hoạt động, tab và cửa sổ đang mở; dữ liệu server nằm trong TanStack Query.

### Phiên đăng nhập và request

```text
AuthProvider → authApi.getMe → axiosClient
  401 → authSession.refreshAuthSession → POST /auth/refresh
      → authStore.refreshSession → cập nhật storage + Zustand
      → thử lại request đúng một lần
```

- `src/lib/authSession.ts` có một promise refresh dùng chung. Khi REST và SSE cùng bị 401, chỉ rotate một refresh token.
- `authStore.revision` tăng khi đăng nhập/đăng xuất, giữ nguyên khi refresh. Response cũ và request thử lại của tài khoản trước bị loại bỏ; refresh đến muộn không khôi phục tài khoản đã logout.
- `ProtectedRoute` đợi `isLoading` trước khi điều hướng. `/me` thành công sau một lần refresh vẫn cập nhật user.
- Token lấy từ `STORAGE_KEYS` trong `src/config/constants.ts`; không ghi token vào URL stream, log hoặc query key.
- Lần thử lại REST vẫn 401 thì hết phiên. 403/409 không kích hoạt refresh.

### Tạo/sửa lịch trình và thông tin Trip

| Thao tác | File giao diện → API | Key cần lưu ý |
| --- | --- | --- |
| Tạo Trip từ dashboard | `CreateTripModal` → `tripApi.createTrip` | `startDate/endDate` là Instant theo ngày Việt Nam |
| Đọc lịch trình | `useItinerary` → `itineraryApi.get` | `days[].id/dayNumber/date/items`, `timeZone` |
| Thêm hoạt động | `ActivityDialog` → `itineraryApi.create` | `dayId`, `title/startTime/endTime/note` |
| Sửa hoạt động | `ActivityDialog` → `itineraryApi.update` | `expectedVersion` lấy từ bản đang sửa |
| Sửa Trip/ngân sách | `TripSettingsDialog` → `tripApi.updateTrip` | `expectedCollaborationVersion`; chỉ gửi field thay đổi |

`utils/schedule.ts` chuyển ngày theo `Asia/Ho_Chi_Minh`: đầu ngày `00:00:00+07:00`, cuối ngày `23:59:59+07:00`. Giờ hoạt động gửi dạng `HH:mm`, không tự đổi sang UTC. Backend hiện cố định múi giờ Việt Nam; nếu hỗ trợ nhiều múi giờ sau này, cần mở rộng helper theo `timeZone` response.

Khi sửa, form giữ version của bản đã mở. 409 không tự ghi đè bằng version mới: form hoạt động có nút đọc lại; form Trip đọc lại cache rồi yêu cầu đóng/mở lại để kiểm tra. Sau thành công, invalidate dữ liệu liên quan để reload vẫn phản ánh dữ liệu server.

### Tìm địa điểm → đề xuất → chốt

```mermaid
sequenceDiagram
    participant UI as PlaceSearch
    participant BE as Backend
    participant V as ProposalDialog / VoteCard
    UI->>BE: GET /places/destinations?q=...
    UI->>BE: GET /places/search?areaId=...&q=...&offset=...
    UI->>BE: POST /places/resolve {externalPlaceId}
    BE-->>UI: {id, place, updatedAt}
    UI->>V: internal place id + hoạt động được chọn
    V->>BE: POST /trips/{tripId}/items/{itemId}/vote-options
    V->>BE: PUT /trips/{tripId}/votes/{voteId}/ballot
    V->>BE: POST /trips/{tripId}/votes/{voteId}/confirm
    BE-->>V: vote + item đã gắn placeId và version mới
    V->>BE: Đọc lại itinerary / vote / place
```

- `features/place/api/placeApi.ts` không gọi Geoapify trực tiếp từ browser. Không đưa provider key của backend vào biến `VITE_*`.
- Chọn `areaId` trước khi tìm, dùng `nextOffset` để chuyển trang. Query truyền `AbortSignal` để hủy request cũ.
- `externalPlaceId` chỉ dùng để resolve; đề xuất dùng `Place.id` nội bộ, không dùng nhầm ID nhà cung cấp.
- Có nút đề xuất cho mobile/bàn phím và kéo thả giữa kết quả tìm kiếm với panel bên phải.
- Một đề xuất luôn gắn với `itemId`; khi chưa có hoạt động, giao diện hướng dẫn thêm/chọn hoạt động.
- `MapPanel` chỉ lấy tọa độ từ các `placeId` đã lưu trên item; proposal chưa chốt không tạo ghim giả trong lịch trình.
- `MapPanel` và `PlaceLabel` dùng chung cache `['place', placeId]`. `safeExternalUrl` chỉ chấp nhận HTTP/HTTPS.

### Bình chọn và bình luận

`DiscussionPanel → useVotes/useComments → voteApi/commentApi → axiosClient`.

| Dữ liệu | Ý nghĩa |
| --- | --- |
| `Vote.status` | Chỉ `OPEN` hoặc `CLOSED` |
| `Vote.resolutionState` | `PENDING`, `CONFIRMED`, `SUPERSEDED`, `CANCELLED` |
| `Vote.nextAction` | Backend quyết định bước tiếp theo; UI hiện thao tác tương ứng |
| `Vote.version` | Dùng cho bầu/rút phiếu, đổi hạn và lifecycle |
| `expectedItemVersion` | Bắt buộc khi chốt hoặc mở chu kỳ thay thế |
| `myOptionId/selectedOptionId` | Phân biệt phiếu của mình với địa điểm đã chốt |
| `nextVoteId/roundNumber` | Liên kết và hiển thị vòng phụ |
| `Comment.memberId` | Quyền sửa theo membership hiện tại, không chỉ theo userId |
| `Comment.version` | Sửa/xóa theo bản đang mở; dữ liệu đổi thì yêu cầu xem lại |

`useInteractionMutation` invalidate Interaction, Itinerary và Trip sau thành công; khi 403/404/409 cũng đọc lại để cập nhật quyền/dữ liệu. Không tự thử lại mutation khi lỗi mạng.

`lib/idempotency.ts` giữ một `Idempotency-Key` cho cùng body khi người dùng gửi lại sau lỗi mạng. Thành công, intent mới hoặc conflict version tạo key mới. Các POST Vote gửi header này; PATCH/PUT/DELETE dùng expected version đúng contract. Key không được dùng thay cho version.

Organizer có lifecycle và quyền xóa bình luận người khác, nhưng không được sửa nội dung của họ. Member đã tạo cuộc bình chọn có thể sửa hạn khi đang bầu. Hết hạn với `AWAITING_RESOLUTION` có nút xử lý kết quả cho Organizer; chỉ hiện hủy khi `ORGANIZER_CHOOSE_OR_CANCEL`. Viewer không có nút ghi dữ liệu. Backend vẫn là nơi kiểm tra quyền cuối cùng.

### Thành viên và lời mời

- `TripMembersDialog → tripApi`: GET members; PATCH role; DELETE member hoặc `/members/me`. Không đổi vai trò Organizer qua form này.
- Backend chưa trả profile đầy đủ của từng thành viên; UI dùng dữ liệu có thật, không giả avatar online hay tên người bầu.
- `ShareTripDialog → tripApi`: POST/GET invitations. EMAIL mới gửi field email; role chọn Member/Viewer. Chỉ báo đã sao chép khi Clipboard API thành công.
- `TripInvitationPage` hiện thông báo chưa thể nhận lời mời. Đã bỏ cách lấy Trip đầu tiên của user và toast tham gia thành công.

### SSE và dữ liệu cập nhật

```text
TripPlannerPage → useTripEvents → runTripEvents
  → fetch /trips/{tripId}/events với Authorization: Bearer ...
  → TextDecoder streaming → SseParser (chunk, UTF-8, CRLF, multiline)
  → STREAM_READY → snapshotCoordinator → invalidate query
  → sự kiện tiếp theo → gom trong 150ms → invalidate lại
  → rớt kết nối → backoff có jitter khoảng 1–30s → READY + snapshot mới
```

- Không dùng native EventSource vì cần Authorization header; không truyền token qua query string.
- Bỏ qua sự kiện nghiệp vụ trước READY. Khi sự kiện đến trong lúc snapshot đang chạy, đánh dấu dirty để đọc tiếp sau đó.
- Payload chỉ là tín hiệu thay đổi; không thay toàn bộ resource bằng payload hoặc xem version như số thứ tự chung.
- 401 refresh một lần cho lượt kết nối; 403/404 dừng; lỗi tạm thời nối lại. Đổi Trip/phiên hoặc unmount hủy reader và timer.
- Không dựa vào replay/Last-Event-ID, không suy ra danh sách online từ số kết nối. Backend hiện dùng registry trên một instance.

## 3. Cấu hình chạy

Sửa `.env` đang dùng theo [.env.example](../.env.example), rồi khởi động lại Vite:

```dotenv
VITE_API_BASE_URL=/api
API_PROXY_TARGET=http://localhost:8080
VITE_GOOGLE_AUTH_BASE_URL=http://localhost:8080/api
VITE_GOOGLE_MAPS_KEY=
VITE_ENABLE_MOCK=false
```

- Backend chạy 8083 thì đổi **cả** `API_PROXY_TARGET` và `VITE_GOOGLE_AUTH_BASE_URL` sang 8083. Proxy mặc định giữ 8080 để tương thích cấu hình cũ; đã sửa lỗi `/ap` trong file example thành `/api`.
- `API_PROXY_TARGET` chỉ dành cho Vite dev, không thay cấu hình reverse proxy production. Production cần route `/api` và SSE đến backend, tắt buffering stream, hoặc dùng API URL tuyệt đối cùng CORS đúng origin.
- OAuth dùng địa chỉ backend trực tiếp để popup/callback cùng origin theo luồng hiện có. Cấu hình Google redirect URI, allowed frontend origin và success handler vẫn phải khớp phía backend.
- Maps key phải bật Maps JavaScript API/billing và giới hạn referrer phù hợp. Mọi `VITE_*` đều công khai trong browser; đây không phải nơi chứa secret. Không có key/lỗi tải SDK thì hiển thị danh sách và mapUri thật.
- CORS khi gọi backend trực tiếp phải cho phép Authorization, Content-Type, Idempotency-Key cùng GET/POST/PUT/PATCH/DELETE. Dev proxy tránh khác origin cho REST/SSE.

Google Maps renderer dùng hướng dẫn chính thức về [tải JavaScript API](https://developers.google.com/maps/documentation/javascript/load-maps-js-api) và [Data layer](https://developers.google.com/maps/documentation/javascript/datalayer).

## 4. Điều kiện backend còn thiếu

Đối chiếu source hiện tại chưa tìm thấy production implementation của `ItineraryAccess`, `PlaceLookup`, `TripCollaborationGuard`. Interaction service có nhánh báo `503 INTERACTION_NOT_CONFIGURED`; frontend hiển thị tính năng chưa sẵn sàng, không chuyển sang dữ liệu giả.

Cần backend nối đủ hook cleanup/membership và publisher tại các writer Trip/Itinerary để việc đổi quyền, xóa dữ liệu, chốt lại và SSE nhất quán. Client nhận stream READY thành công chưa chứng minh tất cả writer đã phát sự kiện.

Chưa có public invitation preview/accept, xóa/reorder/move item, API chi tiêu/chia tiền, ảnh, template hay export trong phạm vi controller đã đối chiếu. Các thao tác này không được giả lập thành công trên planner.

## 5. Kiểm chứng và phần chưa nghiệm thu

```bash
npm run build
npm run lint
npm test
```

Bộ test dùng Node test runner và Vite tải module TypeScript/TSX có sẵn, không thêm dependency. Các adapter/fetch kiểm thử chỉ chạy trong tiến trình test.

- `tests/integration.test.mjs`: framing SSE/UTF-8, snapshot race, idempotency retry, nextAction, ngày Việt Nam, URL an toàn; refresh chung REST/SSE; logout/đổi tài khoản giữa request; chống loop 401; reconnect/READY/403/abort; payload/response/header/version của API.
- `tests/planner-render.test.mjs`: render planner từ cache thật của QueryClient với fixture; quyền ghi của Member, Viewer chỉ đọc, Organizer không sửa comment của người khác; lời mời không báo nhận giả.

**Kết quả tự động:** 23 test qua; production build và lint qua. Route Trip và Dashboard được lazy load; build hiện không còn cảnh báo chunk vượt 500 kB.

**Chưa nghiệm thu:** thao tác trình duyệt, ảnh chụp responsive/focus/bản đồ với key thật, API/DB thật và hai tài khoản thật. Lần kiểm tra môi trường này không kết nối được `localhost:8080/api/trips` và `localhost:8083/api/trips`; không tự coi test transport/SSR là kiểm chứng backend.

Khi backend chạy và hoàn thiện adapter/hook, kiểm tra lần lượt:

1. Đăng nhập email/Google → F5 → tạo Trip → mở Trip.
2. Tạo/sửa hoạt động, sửa ngày/budget; F5 xác nhận dữ liệu còn đúng. Hai user sửa cùng version phải có conflict rõ.
3. Tìm khu vực/địa điểm → resolve → đề xuất → bầu/rút → đóng/chốt; item chỉ đổi placeId sau server xác nhận.
4. Kiểm tra hòa phiếu, vòng phụ, không có phiếu, mở lại một lần, chọn lại, reconfirmation theo `nextAction` backend.
5. Tạo/sửa/xóa comment theo membership; kiểm tra Viewer, Organizer và thành viên bị thu hồi quyền.
6. Hai trình duyệt nhận cập nhật; ngắt mạng/nối lại, token hết hạn, logout, đổi Trip; không còn stream của phiên trước.
7. Kiểm tra rộng 320/768/1024/1440px, Tab/Shift+Tab, phím mũi tên ở tabs, Escape và focus trong modal, clipboard lỗi, Maps thiếu key.

Các bước cần backend chưa đáp ứng vẫn là phần nghiệm thu đang chờ, không phải yêu cầu tự bổ sung backend trong đợt frontend này.
