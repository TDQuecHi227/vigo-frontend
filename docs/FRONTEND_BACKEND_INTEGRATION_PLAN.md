# Kế hoạch hoàn thiện frontend theo backend hiện có

> Ngày đối chiếu: **16/11/2026**. Người dùng đã duyệt triển khai. Frontend đã được thực hiện ngày **17/11/2026**; xem [bàn giao, luồng code và điều kiện nghiệm thu](./FRONTEND_INTEGRATION_STATUS.md). Các phần bên dưới mô tả hiện trạng tại lúc lập kế hoạch; nghiệm thu backend thật vẫn phụ thuộc các điều kiện mục 6.

## 1. Kết quả cần đạt

Người dùng đăng nhập → vào chuyến đi → xem lịch trình thật → tạo/sửa hoạt động → tìm địa điểm thật → đề xuất, bình chọn, thảo luận và chốt địa điểm khi backend đã nối đủ → nhận cập nhật từ các thành viên qua SSE.

Trang `/trips/:tripId` dùng bố cục ảnh Quốc Huy đã gửi:

- Header: tên/ngày chuyến đi, thành viên, chia sẻ và thao tác theo quyền.
- Cột trái: tổng quan, danh sách ngày và ngân sách dự kiến.
- Cột giữa: lịch trình theo ngày, thêm/sửa hoạt động, chọn giờ, tìm địa điểm.
- Cột phải: Bản đồ / Thảo luận; đề xuất địa điểm, Vote và Comment theo hoạt động được chọn.

Phạm vi duyệt là **frontend và kiểm chứng hợp đồng API**. Các API/adapter backend còn thiếu được ghi thành điều kiện tích hợp; kế hoạch này không mặc nhiên bao gồm viết thêm backend.

## 2. Hiện trạng đã xác nhận

| Phần | Frontend hiện tại | Backend hiện tại | Hướng xử lý |
| --- | --- | --- | --- |
| Auth | Có email/Google, store, route bảo vệ, refresh interceptor | Có auth và session | Chuẩn hóa khôi phục phiên và đồng bộ token để dùng được cho cả REST/SSE |
| Dashboard/Trip | Đã có trang, API và hooks | Có CRUD Trip, thành viên | Kế thừa và sửa contract thiếu, không làm lại marketing/dashboard toàn bộ |
| Trang chi tiết | `TripDetailPage` mới hiển thị banner/thẻ giới thiệu workspace | Có dữ liệu Trip/Itinerary | Thay phần giới thiệu bằng canvas hoạt động thật |
| Itinerary | Chưa có API/hooks riêng; type item thiếu version | GET, tạo item, PATCH item; Trip PATCH có version | Nối đúng thao tác đã được expose |
| Place | Chưa có module FE | Geoapify destinations/search/resolve/get internal place | Tìm và resolve qua BE, dùng ID nội bộ cho Vote |
| Vote/Comment | Chưa có module FE | Có controller/service/repository và lifecycle | Xây UI/API đúng contract; nghiệm thu thật phụ thuộc adapter BE |
| SSE | Chưa có client FE | Có stream theo Trip, Bearer, READY và invalidation events | Thêm fetch streaming, reconnect, snapshot và invalidation |
| Lời mời | Có API tạo/liệt kê; trang nhận lời mời đang dùng Trip đầu tiên và toast thành công giả | Controller hiện expose tạo/liệt kê; chưa thấy preview/accept/revoke/resend public endpoints | Dùng link thật từ create API; bỏ hành vi tham gia giả; chỉ nối accept khi có endpoint |
| Ngân sách | Có `estimatedBudget` | Đọc/sửa budget trong Trip | Làm tổng ngân sách dự kiến; chưa làm chia tiền/settlement |
| Finance/Photos/Templates | Một số mock/khung trong kế hoạch cũ | Chưa thấy controller nghiệp vụ tương ứng | Ngoài đợt tích hợp này |

Các sai khác contract cần sửa sớm:

- `TripResponse.collaborationVersion` và `UpdateTripRequest.expectedCollaborationVersion` có ở BE, FE chưa khai báo.
- Item BE có `version`; FE hiện chưa có.
- Create/update item chưa nhận `placeId` tùy ý. Gắn địa điểm theo luồng chốt Vote hiện có, không tự thêm field ngoài DTO.
- Auth dùng `ApiResponse<T>`; Trip/Itinerary/Place/Interaction thường trả DTO trực tiếp, page hoặc 204. Không unwrap mọi response theo một công thức.
- `PlaceSearchResponse` trả `results/offset/limit/nextOffset`, không phải page kiểu danh sách Trip.
- `VoteOptionResponse` chỉ có `id/placeId/voteCount`; cần lấy chi tiết địa điểm theo ID. Backend không trả danh tính từng người bầu để dựng avatar voter như ảnh.
- `npm test` đang trỏ `tests/*.test.mjs` nhưng checkout hiện tại không có thư mục `tests`; cần tạo bộ kiểm tra phù hợp khi triển khai.

## 3. Thiết kế được áp dụng

Ưu tiên bố cục ảnh người dùng cung cấp và bộ token đang chạy trong `src/index.css`: cam `#FF6500`, đen, trắng. `DESIGN.md` vẫn dùng để tham khảo hệ thống component/kích thước, nhưng có bảng màu cũ; không tự đổi toàn bộ sản phẩm trở lại teal.

- Desktop từ 1280px: ba cột, header và vùng làm việc có cấu trúc cuộn rõ ràng.
- Tablet: sidebar dạng drawer, timeline và panel bên phải tùy không gian.
- Mobile: chuyển tab Lịch trình / Thảo luận / Bản đồ; không ép ba cột vào màn hình nhỏ.
- Mọi phần có loading, empty, lỗi, quyền chỉ đọc và trạng thái backend chưa cấu hình khi phù hợp.
- Kéo địa điểm vào đề xuất là tiện ích; luôn có nút thay thế cho bàn phím/mobile.
- Avatar header lấy thành viên thật, có thể dùng chữ viết tắt khi không có ảnh. Không tự hiện online/presence khi BE chưa có dữ liệu.
- Hình địa điểm thiếu thì dùng placeholder trung tính, không bịa ảnh/voter/rating hoặc số phiếu.

## 4. Thứ tự triển khai

```mermaid
flowchart TD
    P0[P0: Chốt contract và phụ thuộc] --> P1[P1: Auth, HTTP, DTO và cache]
    P1 --> P2[P2: Canvas và lịch trình thật]
    P2 --> P3[P3: Tìm địa điểm và bản đồ]
    P2 --> P4[P4: Thành viên và chia sẻ]
    P3 --> P5[P5: Comment và Vote]
    BE[Adapter và hook backend sẵn sàng] --> P5
    P5 --> P6[P6: SSE và đồng bộ]
    P4 --> P7[P7: Kiểm thử tích hợp và bàn giao]
    P6 --> P7
```

P2–P4 có thể hoàn thiện bằng API đang có. Phần UI/API của P5 và transport SSE có thể xây trước, nhưng không đánh dấu toàn bộ luồng cộng tác đã hoàn thành khi adapter/hook BE chưa hoạt động thật.

### P0 — Chốt hợp đồng và điều kiện chạy

**Công việc:**

- Lập bảng endpoint/DTO/quyền/version/response thực tế từ controller và service, không lấy endpoint dự kiến trong tài liệu cũ làm API đã có.
- Chốt origin/port chạy dev, Vite proxy, URL Google riêng và CORS; cấu hình hiện tại proxy REST đến `localhost:8080`, cần khớp backend thực tế.
- Xác nhận MongoDB test có transaction, index cần thiết và Geoapify đã cấu hình. Không đưa API key backend vào bundle FE.
- Chốt ma trận quyền theo các service: Organizer/Member/Viewer và quyền tác giả Comment; ẩn/disable đúng thao tác, vẫn xử lý BE từ chối.
- Ghi lại các blocker mục 6 để bàn giao BE và dùng làm điều kiện nghiệm thu.

**Đầu ra:** bảng contract và danh sách ready/blocked rõ ràng; không dựng adapter giả cho backend.

### P1 — Đồng bộ nền tảng auth, HTTP và dữ liệu

**Công việc:**

- Bổ sung DTO/version, kiểu phân trang và lỗi theo response BE thực tế.
- Sửa khôi phục phiên khi access token hết hạn; tránh điều kiện `initialToken` khiến `/me` thành công nhưng user không cập nhật.
- Đồng bộ token trong storage với Zustand sau refresh, vì client SSE không được dùng access token cũ từ store.
- Tách một cơ chế refresh dùng chung cho Axios và SSE, tránh hai nơi cùng rotate một refresh token. Giữ retry có giới hạn, không tự retry mutation nguy hiểm.
- Route bảo vệ có trạng thái khôi phục phiên; xử lý logout/expired, đổi user và dọn cache/kết nối đúng cách.
- Chuẩn hóa lỗi 400/401/403/404/409/429/503 và phân biệt lỗi quyền với dữ liệu rỗng.
- Quy định query keys theo resource; dữ liệu BE ở TanStack Query, UI state ở Zustand/local state.

**Nghiệm thu:** đăng nhập → F5 → mở Trip → access token hết hạn vẫn khôi phục đúng; refresh lỗi đưa về trạng thái hết phiên, không vòng lặp. REST và stream dùng cùng phiên mới.

### P2 — Canvas ba cột và lịch trình thật

**Công việc:**

- Tạo `TripCanvasLayout` cho route Trip, tránh lặp header dashboard và header planner.
- Chuyển `TripDetailPage` thành trang điều phối, component được chia theo nhiệm vụ thay vì ghép toàn bộ logic vào trang.
- Đọc Trip, membership và `GET /trips/{tripId}/itinerary`; dùng `days`, `dayNumber`, `date`, `timeZone` từ response.
- Sidebar chọn ngày; timeline có hoạt động/empty state, form tạo và sửa tiêu đề, giờ bắt đầu/kết thúc, ghi chú.
- Nối POST tạo item và PATCH sửa item với `expectedVersion` mới nhất.
- Nối sửa tên/ngày Trip/ngân sách dự kiến với `expectedCollaborationVersion`; xử lý conflict và việc BE từ chối rút ngắn lịch làm mất dữ liệu.
- Dùng múi giờ `Asia/Ho_Chi_Minh`/`timeZone` response cho lịch; chuyển Instant và ngày nhập đúng cách, tránh lệch ngày.
- Sau mutation cập nhật từ response rồi invalidation dữ liệu liên quan. 409 tải bản mới và cho người dùng xem lại trước khi gửi tiếp, không ghi đè tự động.

**Giới hạn theo API:** chưa thêm xóa/reorder/move item bằng thao tác server vì controller chưa expose các API đó. `ItemDeletionPreviewResponse` đơn lẻ không chứng minh endpoint đã tồn tại.

**Nghiệm thu:** dữ liệu mới/sửa vẫn đúng sau reload; đổi ngày không lệch múi giờ; hai người sửa cùng version không ghi đè âm thầm; Viewer không có thao tác ghi ngoài quyền.

### P3 — Địa điểm thật và tab bản đồ

**Công việc:**

- Module Place: chọn vùng qua destinations; tìm theo `areaId` hoặc cặp tọa độ, không gửi hai cách cùng lúc.
- Search có debounce, hủy request cũ, phân trang theo `nextOffset`; trạng thái giới hạn provider/không cấu hình/không kết quả được phân biệt.
- Resolve `externalPlaceId` để nhận `id` nội bộ trước khi đưa địa điểm vào đề xuất Vote. Cache place detail dùng chung, tránh gọi lặp mỗi lần render option.
- UI hiển thị tên/địa chỉ, attribution do API cung cấp; không suy diễn field ảnh/rating chưa có.
- Đề xuất luôn gắn với một hoạt động cụ thể. Nếu chưa có hoạt động, hướng dẫn tạo/chọn hoạt động trước; không tạo Vote không có `itemId`.
- Tab bản đồ hiển thị marker theo tọa độ, chọn marker ↔ hoạt động và lọc theo ngày. Theo hướng renderer Google Maps trong thiết kế cũ nếu key đã được cấu hình; dữ liệu tìm địa điểm vẫn qua Geoapify BE.
- Nếu renderer/key chưa sẵn sàng, hiển thị trạng thái rõ ràng và `mapUri` thật; phần bản đồ tương tác được ghi là phụ thuộc cấu hình, không dùng ảnh tĩnh để báo hoàn tất.

**Giới hạn:** chưa hứa tối ưu tuyến đường, thời gian di chuyển hoặc giá vé khi chưa có dịch vụ/API tương ứng.

**Nghiệm thu:** tìm → resolve → chọn/chuyển sang đề xuất dùng đúng internal place ID; kết quả request cũ không đè kết quả mới; marker phản ánh đúng địa điểm đã được BE lưu/chốt.

### P4 — Thành viên, chia sẻ và ngân sách dự kiến

**Công việc:**

- Panel thành viên thật: xem danh sách, phân quyền, xóa thành viên, rời Trip theo quyền BE.
- Nối tạo/liệt kê lời mời; sao chép chính xác `invitationUrl` BE trả về, kiểm tra clipboard thành công rồi mới báo đã sao chép.
- Xóa cách tự dựng `VIGO-${tripId}`, lấy Trip đầu tiên làm thông tin lời mời và toast giả “đã tham gia”.
- Trang nhận lời mời chỉ hoàn thiện preview/accept khi backend có endpoint thật; khi chưa có thì biểu thị chức năng chưa khả dụng, không gọi `/trips` rồi chọn đại một Trip.
- Ngân sách chỉ hiển thị/sửa `estimatedBudget` trong Trip. Chưa có danh sách chi tiêu, ai nợ ai, thanh toán hoặc số dư nhóm thật để nối.
- Nếu thay membership/xóa Trip, xử lý cache và điều hướng đúng; nghiệm thu đồng bộ Vote/SSE phụ thuộc hook BE ở mục 6.

**Nghiệm thu:** quản lý thành viên tuân thủ quyền; tạo/copy lời mời dùng dữ liệu thật; UI không thông báo tham gia thành công khi chưa có API accept.

### P5 — Comment và đầy đủ vòng đời Vote

**Công việc:**

- Comment theo item: đọc phân trang, tạo, sửa/xóa với version; phân biệt `memberId` với `authorUserId` để kiểm tra quyền và hiển thị.
- Vote theo item: xem các vòng, thêm đề xuất, bỏ/đổi/rút phiếu và sửa deadline theo quyền.
- Organizer có đóng/mở lại/chốt/hủy/chọn lại; gửi đúng `expectedVersion`, `expectedItemVersion`, `optionId`.
- Render theo `status`, `resolutionState`, `nextAction`, `myOptionId`, `nextVoteId`, số phiếu và cờ cần chốt lại; không tự viết lại thuật toán thắng/hòa ở FE.
- Deadline hết ở client chỉ kích hoạt tải lại/trạng thái đang xử lý; chờ BE quyết định kết quả và vòng phụ.
- Một `Idempotency-Key` cho một thao tác POST logic; retry do mất response giữ nguyên key và body. Đổi nội dung/thao tác mới tạo key mới; 409 version không tự sửa body rồi retry bằng key cũ.
- Chốt thành công dùng snapshot trả về và refetch Itinerary/Trip; không tự gán `item.placeId` như đã lưu khi BE chưa xác nhận.
- Đọc/ghi thất bại không fallback dữ liệu demo. `503 INTERACTION_NOT_CONFIGURED` hiển thị thông báo và vô hiệu hóa hành động liên quan có thể giải thích được.

**Nghiệm thu khi BE ready:** đủ các nhánh thắng, hòa/vòng phụ, không phiếu, mở lại, chốt, hủy, conflict, retry trùng; Comment đúng quyền/version. Không dựng avatar từng người bầu vì response không cung cấp danh tính này.

### P6 — SSE và đồng bộ nhiều thành viên

**Công việc:**

- Fetch streaming `GET /trips/{tripId}/events` với Bearer; không truyền JWT vào URL và không dùng EventSource native để giả rằng có header Authorization.
- Parser xử lý chunk không trùng event, UTF-8 nhiều byte, nhiều dòng data, CRLF/LF, heartbeat và lỗi kết nối.
- Một kết nối cho Trip đang mở; abort khi đổi Trip, logout/unmount hoặc mất quyền.
- Chờ `STREAM_READY` rồi tải REST snapshot. Event tới trong lúc snapshot đang tải đánh dấu dirty và refetch sau khi snapshot hoàn tất, tránh mất cập nhật.
- Event là tín hiệu invalidation: gom/refetch có kiểm soát các query liên quan, không coi payload là toàn bộ resource hay version là sequence chung.
- Reconnect có backoff/jitter theo contract; sau reconnect luôn READY + snapshot vì BE không bảo đảm replay/Last-Event-ID.
- 401 dùng refresh chung tối đa một lần cho lượt mở stream; 403/404 dừng; lỗi tạm thời có backoff. Kết nối đóng giữa chừng cần xác nhận quyền/phiên trước khi mở lại.
- UI có trạng thái kết nối/đang nối lại/mất quyền, tránh mở chồng stream từ các timer cũ.

**Nghiệm thu:** hai tài khoản thấy cập nhật thật mà không F5; mất mạng khôi phục đúng snapshot; logout/đổi Trip/thu hồi quyền không để stream cũ tiếp tục cập nhật màn hình.

**Lưu ý:** transport READY/heartbeat không chứng minh mọi mutation Trip/Itinerary đã publish event. Phải kiểm tra publisher và hook thực tế từng nhóm thao tác.

### P7 — Kiểm thử tích hợp, giao diện và bàn giao

**Công việc:**

- Khôi phục script test hoạt động và thêm test tập trung: refresh chung REST/SSE, DTO/response, version conflict, key retry ổn định, framing SSE, snapshot race, permission, đường lời mời không giả thành công.
- Kiểm thử UI tại 320/768/1024/1440px; bàn phím, dialog/focus, form lỗi, overflow và dữ liệu dài.
- Kiểm tra với backend và DB test: tạo Trip/hoạt động, tìm địa điểm, Vote/Comment, hai user, hết token, mất quyền, reconnect và reload. Test mock không thay nghiệm thu API/DB thật.
- Chạy build/lint/test; kiểm tra trình duyệt và console khi công cụ truy cập được.
- Cập nhật danh mục mock: những phần đã nối đánh dấu thật, phần chưa có API ghi đúng trạng thái. Không theo gợi ý fallback mock cũ cho dữ liệu nghiệp vụ khi API lỗi.
- Bàn giao bảng UI → hook → API → endpoint, query keys, cấu hình, blocker còn lại và kết quả kiểm chứng.

**Nghiệm thu:** chỉ kết luận một luồng hoàn thành khi đã chạy đúng API và quyền/version thực tế; kiểm tra nào chưa làm hoặc bị chặn phải được ghi rõ.

## 5. Cấu trúc file dự kiến

Kế thừa những module đã có, tránh tạo hai API client hoặc hai nguồn dữ liệu Trip:

```text
src/
  layouts/TripCanvasLayout.tsx
  lib/authSession.ts                 # refresh dùng chung cho REST/SSE
  components/feedback/               # loading, error, empty, unavailable dùng chung
  features/
    auth/                            # sửa bootstrap/store/guard hiện có khi cần
    trip/
      api/, hooks/, types/            # mở rộng code hiện có, thêm version đúng BE
      components/                    # header, member/invitation/settings panels
      pages/TripDetailPage.tsx        # điều phối planner, không chứa mọi logic
    trip-planner/
      api/itineraryApi.ts
      hooks/, types/, schemas/
      stores/plannerStore.ts          # ngày/item/tab đang chọn; không giữ bản sao dữ liệu BE
      components/                    # sidebar, ngày, item, form hoạt động, panel phải
    place/
      api/placeApi.ts
      hooks/, types/, components/     # search, resolve, chi tiết, map
    interaction/
      api/commentApi.ts, voteApi.ts
      hooks/, types/, schemas/
      components/                    # thread, vote card, option, organizer actions
    collaboration/
      api/tripEventsClient.ts
      hooks/useTripEvents.ts
      types/, components/            # framing/event và connection status
tests/
docs/
```

Query keys dự kiến: `['trip', tripId]`, `['trip-members', tripId]`, `['itinerary', tripId]`, `['item-votes', tripId, itemId]`, `['vote', tripId, voteId]`, `['item-comments', tripId, itemId, page]`, `['place', placeId]`. Chốt thống nhất với hooks hiện có ở P1, không để hai key khác nhau giữ cùng dữ liệu mà không invalidation.

## 6. Điều kiện backend cần theo dõi riêng

| Điều kiện | Hiện trạng đọc từ source | Ảnh hưởng / cách triển khai FE trước |
| --- | --- | --- |
| `ItineraryAccess` production | Chưa thấy implementation | Comment/Vote cần item thật; FE vẫn dựng được component và API, chưa nghiệm thu xuyên suốt |
| `PlaceLookup` production | Chưa thấy implementation | Đề xuất cần xác nhận internal place ID, không thể lấy mock test làm production |
| `TripCollaborationGuard` production | Chưa thấy implementation | Mutation tương tác cần guard trong cùng transaction; không chữa bằng debounce/khóa nút FE |
| Hook cleanup/membership/publisher ở writer Trip/Itinerary | Có implementation phía Interaction, chưa thấy nối ở các writer liên quan | Cần BE nối để xóa, đổi quyền và chốt lại phiếu/SSE nhất quán; chưa nghiệm thu các ca này chỉ bằng UI |
| MongoDB transaction và indexes | Có cấu hình/code, chưa xác nhận môi trường đang chạy | Dùng DB test phù hợp và kiểm chứng; không coi test mock là bằng chứng transaction thật |
| Public invitation preview/accept | Chưa thấy endpoint trong controller | Dừng ở tạo/liệt kê/share đúng API; trang nhận lời mời không tự cho tham gia |
| Xóa/reorder/move item | Chưa thấy endpoint | Chỉ đọc/tạo/sửa đã được hỗ trợ; bổ sung thao tác sau khi contract có thật |
| Map renderer/key | Có hướng Google Maps trong thiết kế, chưa có renderer FE | Chốt cấu hình ở P0; chưa tính hoàn thành bản đồ tương tác nếu thiếu key |
| Finance/photos/templates/export | Chưa có API tương ứng trong phạm vi đọc | Không dựng thao tác giả như chi tiền, tải ảnh hoặc xuất PRO thành công |

SSE hiện thiết kế cho một backend instance. Phạm vi FE này không bổ sung broker hoặc làm cơ chế replay server.

## 7. Mốc bàn giao và phạm vi xin duyệt

| Mốc | Giai đoạn | Người dùng nhận được |
| --- | --- | --- |
| M1 | P0–P2 | Canvas giống bố cục tham chiếu, auth ổn định và timeline đọc/tạo/sửa bằng API thật |
| M2 | P3–P4 | Tìm/resolve địa điểm, bản đồ theo cấu hình, quản lý thành viên, ngân sách dự kiến và share lời mời thật |
| M3 | P5–P6 | UI cộng tác đầy đủ và SSE; nghiệm thu Vote/Comment thật sau khi BE đáp ứng điều kiện mục 6 |
| M4 | P7 | Kết quả kiểm thử, bản hoàn thiện responsive và tài liệu bàn giao |

**Đề xuất duyệt:** thực hiện frontend theo toàn bộ kế hoạch này, bắt đầu M1 rồi M2; chuẩn bị M3 theo contract đã có, theo dõi blocker backend rõ ràng. Ngân sách chi tiết/settlement, ảnh, template, export và các endpoint chưa có không nằm trong đợt này. Việc viết thêm backend sẽ là phạm vi riêng nếu người dùng yêu cầu.

## 8. Nguồn đối chiếu

- [Trang chi tiết hiện có](../src/features/trip/pages/TripDetailPage.tsx), [trang lời mời](../src/features/trip/pages/TripInvitationPage.tsx), [tripApi](../src/features/trip/api/tripApi.ts), [DTO FE](../src/features/trip/types/trip.types.ts).
- [AuthProvider](../src/app/providers/AuthProvider.tsx), [authStore](../src/features/auth/stores/authStore.ts), [Axios](../src/lib/axiosClient.ts), [Vite proxy](../vite.config.ts), [token giao diện](../src/index.css).
- [Trip controller](../../../vigo-backend/src/main/java/com/vigo_be/modules/trip/controller/TripController.java), [Invitation controller](../../../vigo-backend/src/main/java/com/vigo_be/modules/trip/controller/TripInvitationController.java), [Itinerary controller](../../../vigo-backend/src/main/java/com/vigo_be/modules/itinerary/controller/ItineraryController.java), [Place controller](../../../vigo-backend/src/main/java/com/vigo_be/modules/place/controller/PlaceController.java).
- [Bàn giao Interaction](../../../vigo-backend/src/main/java/com/vigo_be/modules/interaction/README.md), [vòng đời Vote](../../../vigo-backend/src/main/java/com/vigo_be/modules/interaction/LIFECYCLE.md), [SSE](../../../vigo-backend/src/main/java/com/vigo_be/modules/interaction/SSE.md), [mock và adapter còn thiếu](../../../vigo-backend/docs/SPRINT_2_MOCK_DATA_AND_INTEGRATION_GUIDE.md).
- [Kế hoạch cũ](./FE_IMPLEMENTATION_PLAN.md), [danh mục mock](./MOCK_DATA_REGISTRY.md), [Design System](../DESIGN.md) và ảnh tham chiếu người dùng gửi trong chat.
