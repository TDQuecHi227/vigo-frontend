# Lỗi phát hiện khi chạy Chrome có cửa sổ

## E2E-AUTH-001 — Logout trên giao diện chưa thu hồi refresh token

- Ngày ghi nhận: 13/12/2026.
- Test case: **VIGO-AUTH-022** trong `ViGo_Test_Cases_Chi_Tiet.xlsx`.
- Trạng thái: mới phát hiện, chưa sửa.
- Môi trường: Chrome cài trên máy, project `chrome-ui`, frontend local và backend thật.

### Tái hiện

1. Đăng nhập bằng form trên Chrome, lưu refresh token của đúng phiên test trong bộ nhớ test.
2. Mở menu tài khoản trên header, bấm **Đăng xuất**.
3. Kiểm tra UI đã về trang công khai/đăng nhập và localStorage không còn access/refresh token.
4. Dùng refresh token vừa lưu gọi `POST /api/auth/refresh`.

**Mong đợi:** token của phiên đã logout bị từ chối; không cấp phiên/token mới.

**Thực tế:** backend trả **HTTP 200** và cấp lại token. Test không lưu giá trị token trong báo cáo và đã thu hồi phiên test qua API khi dọn dẹp.

### Đối chiếu mã nguồn

[`AppHeaderLayout.tsx`](../src/layouts/AppHeaderLayout.tsx) gọi `logout()` của Zustand store khi bấm nút. [`authStore.ts`](../src/features/auth/stores/authStore.ts) chỉ xóa localStorage và trạng thái React, không gọi API logout.

Ứng dụng đã có [`authApi.logout`](../src/features/auth/api/authApi.ts) và [`useLogout`](../src/features/auth/hooks/useAuth.ts) để gọi backend. Hướng sửa là nối thao tác header với luồng logout API, đồng thời xử lý cache, điều hướng và tình huống mất kết nối theo chính sách đã thống nhất.

### Bằng chứng và lệnh chạy lại

Trong `playwright-report/index.html`, tìm `VIGO-AUTH-022`; lỗi assertion ghi rõ `Expected: 401`, `Received: 200`, kèm screenshot. `playwright-report/excel-cases.csv` ghi **Fail** cho case này. Các thư mục kết quả bị Git bỏ qua.

```powershell
npm.cmd run test:e2e:chrome -- --grep VIGO-AUTH-022
```

Các lần lỗi trước do test yêu cầu cứng redirect về `/` đã được sửa: `/login` cũng là đích hợp lệ theo tiêu chí workbook. Lỗi được ghi nhận ở đây là việc refresh token vẫn dùng được sau logout, không phải đường dẫn điều hướng.

## Các phát hiện bổ sung khi chạy các sheet tiếp theo — 13/12/2026

Các mã dưới đây là **case không đạt**; nhiều case có thể cùng một nguyên nhân. Xem actual result và evidence trong workbook/ledger để đối chiếu từng lần chạy, không coi số case Fail là số lỗi độc lập.

| Nhóm | Case liên quan | Quan sát |
| --- | --- | --- |
| Khung giờ hoạt động — đã phân loại lại | ITIN-004 | Chính sách ngày13/12 cho phép qua đêm trong chuyến. 10:00–09:00 ngày đầu với `endDayOffset=1` phù hợp. Case004 chạy lại trên ngày cuối để kiểm tra vượt phạm vi và đạt; đây là thay đổi tiêu chí hiệu lực, không phải sửa mã ứng dụng. |
| Bình chọn đồng thời | VOTE-012, VOTE-013, E2E-014 | Hai request đồng thời có một request HTTP 500; hai tài khoản chỉ ghi nhận một phiếu trong lần thử. |
| Chi phí đồng thời | EXP-018 | Một request sửa thành công, request còn lại HTTP 500; chưa có phản hồi xung đột được xử lý rõ ràng. |
| Tiền thập phân | EXP-009, SETTLE-005, E2E-015 | Số tiền thập phân được API nhận HTTP 201, trong khi case yêu cầu từ chối tiền không nguyên. |
| Người chia rỗng | EXP-011 | API nhận danh sách người tham gia rỗng và tạo khoản chi, thay vì từ chối theo case. |
| Chia theo tỷ lệ | EXP-004, EXP-005, EXP-007, E2E-009 | Form chưa có nhập tỷ lệ; kiểm tra Java trực tiếp cho thấy enum/hàm hiện chưa hỗ trợ RATIO/PERCENTAGE. Chia đều và giữ tổng tiền đạt ở các vector đã chạy. |
| SSE sau mất kết nối | SSE-005, SSE-007 | Kết nối lại được nhưng dữ liệu bỏ lỡ chưa được đồng bộ, UI còn nội dung cũ. |
| SSE ngắt/kết nối liên tiếp | SSE-006 | Đến lần kết nối tiếp theo nhận HTTP 429, client dừng thử lại; chưa hoàn thành đủ năm lần phục hồi. |
| Nền bản đồ khác workbook | MAP-031 | Giao diện hiện dùng Google/Esri; chưa có lựa chọn nền OpenStreetMap như tiêu chí Excel. Tìm kiếm/marker/định tuyến đã được kiểm tra riêng; case này không có nghĩa bản đồ hoàn toàn không hoạt động. |
| Bộ lọc gợi ý ẩm thực | FOOD-001, FOOD-017, E2E-016 | Chưa có giao diện nhập tiêu chí loại ẩm thực/ngân sách cho gợi ý theo các bước trong Excel. |

E2E-013 tái hiện lỗi logout ở phần đầu tài liệu. Các case hồi quy dừng ở phản ví dụ đã thất bại; không được diễn giải thành toàn bộ suite con đã đạt.

ALBUM-012 được kiểm tra theo quyết định người dùng: chấp nhận URL ký sẵn tối đa 5 phút. API ngoài nhóm trả 403, URL hợp lệ tải được ảnh và sửa `expires_at` bị từ chối. Đây không được ghi là lỗi vượt quyền sau khi chính sách đã được xác nhận.

Các lỗi của bộ test về locator, chờ ảnh tải, độ chính xác timestamp MongoDB, giới hạn phân trang và biên nhận dọn dữ liệu đã được điều chỉnh và chạy lại. Không đưa các kết quả lỗi công cụ cũ vào Defect Log hiện tại.

## Sau khi chốt52 mục còn lại

Kết quả52 mục:29Pass,18Fail,5Blocked. Toàn workbook296 case:201Pass,39Fail,56Blocked. Các quy tắc mới có thể chỉ ra khoảng thiếu tính năng so với tiêu chí vừa chốt; không coi mọi Fail là lỗi hồi quy hoặc mỗi case là một lỗi độc lập. Quyết định đầy đủ ở [TEST-DECISIONS.md](TEST-DECISIONS.md) và Excel.

| Nhóm | Case mới không đạt | Quan sát |
| --- | --- | --- |
| Nhiều Organizer | MEM-014 | API trả400 khi thử cấp Organizer thứ hai; backend hiện chỉ cho một Organizer. Chưa đáp ứng quy tắc nhiều Organizer đã chọn cho đợt này. |
| Bộ lọc tìm địa điểm | MAP-005, MAP-006 | Chưa có bộ lọc danh mục/ẩm thực và tiền VND trong giao diện tìm địa điểm được kiểm thử. |
| Ngân sách mẫu | TPL-003 | Budget1.5 được nhận201; quy tắc hiệu lực yêu cầu số nguyên không âm. |
| Đề xuất mẫu | TPL-014 | Kết quả đề xuất vẫn gồm mẫu ngoài điểm đến/số ngày yêu cầu; DRAFT kiểm tra riêng không được công bố. |
| Cấu hình trọng số | FOOD-003 | Chưa có cơ chế áp dụng trọng số20/80; điểm không đổi so với60/40. Không coi query chưa được hỗ trợ là cấu hình đã được lưu. |
| Giá VND và giờ mở cửa | FOOD-004,005,006,007; E2E-010 | API giữ cả quán giá đối chứng vượt ngân sách và quán đóng cửa, kể cả đúng giờ đóng hoặc qua đêm. Unit scorer21 assertions đạt nhưng chưa chứng minh tính năng giờ mở cửa đã có. |
| Chia tỷ lệ | EXP-006 | Positive control50/30/20 trả400 vì RATIO chưa được hỗ trợ; không đánh Pass từ việc từ chối90/120. |
| Trần khoản chi | EXP-010 | Backend nhận1.000.000.000.001đ, vượt trần nghiệp vụ1.000.000.000.000đ mới chốt. |
| Rời nhóm còn nợ | EXP-025 | Thành viên đang nợ rời được, HTTP200. |
| Thanh toán và đối soát | SETTLE-004, SETTLE-011 | Nhận thanh toán100.001 khi nợ100.000; xác nhận khoản chờ100.000 sau khi giảm nợ còn50.000 vẫn200. |
| Biên dung lượng ảnh | ALBUM-005 | 10MiB−1,10MiB và10MiB+1 đều500; không lưu metadata. Cần kiểm tra cấu hình multipart và xử lý lỗi giới hạn dung lượng. |
| Xóa hoạt động có ảnh | ALBUM-014 | Xóa hoạt động204 nhưng còn1metadata ảnh và tài nguyên chưa được dọn. Bộ test dùng API xóa ảnh riêng trong finally để không bỏ rác fixture. Một lần harness cũ xóa cả chuyến trước khi dọn ảnh đã được khôi phục dọn qua Cloudinary, giới hạn chặt theo receipt của đúng chuyến E2E. |

Các ca đổi/hủy phiếu, kéo sang ngày khác, email chuẩn hóa, thông báo/đọc thông báo và unit phân quyền đã được chạy lại sau sửa harness và đạt. Ca khóa/mở USER và xử lý báo cáo đạt phần API/audit, vẫnBlocked toàn case do chưa có màn hình Admin. Đăng ký cần hộp thư test; migration cần môi trường riêng.

E2E-018 đạt15 thành viên/15SSE thật:60 mẫu sự kiện, p95=1.204ms,max=1.266ms, không thiếu/trùng trong lần chạy. Client SSE nhẹ qua Vite proxy; không diễn giải thành đo15 bản đồ đầy đủ hoặc tải production.
