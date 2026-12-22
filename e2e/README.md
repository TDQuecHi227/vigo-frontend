# Playwright cho ViGo

Chạy kiểm thử UI và API với backend thật. Ngoài bộ khởi đầu, suite workbook đăng ký 296 case thuộc 16 sheet, chạy các case đủ tiền điều kiện và ghi rõ Blocked khi thiếu dữ liệu/môi trường hoặc quy tắc chưa được xác nhận. Đăng ký case không đồng nghĩa case đã được thực thi hoặc đạt.

Ngày13/12/2026, người dùng giao quyền tự chốt52 mục cần xác nhận. Xem [tiêu chí hiệu lực và cách truy vết](TEST-DECISIONS.md); suite áp dụng [decisions.json](cases/decisions.json), không tự skip các mục này vì thiếu quyết định nữa.

## Chạy

Yêu cầu Node 24, dependency đã cài, Chromium của Playwright và backend hoạt động. File `playwright.config.ts` tự mở Vite ở cổng 5173 nếu chưa có server, hoặc dùng server đang chạy ở local. Backend không được tự khởi động hoặc tự đổi database.

```powershell
# Kiểm tra tài khoản, chuyến đi và quyền; không cần mở browser
npm.cmd run test:e2e:preflight

# Nhóm public: validation, login UI, API thiếu/sai token
npm.cmd run test:e2e:public

# Toàn bộ bộ kiểm tra khởi đầu trên Chromium
npm.cmd run test:e2e

# Mở Chrome thật, có cửa sổ; chạy tuần tự các case UI, chậm 500 ms mỗi thao tác
npm.cmd run test:e2e:chrome

# Kiểm tra kiểu cho config và test
npm.cmd run test:e2e:types

# Mở báo cáo HTML
npm.cmd run test:e2e:report
```

Firefox/Edge có lệnh riêng `test:e2e:firefox`, `test:e2e:edge`. Chỉ chạy khi đã cài browser tương ứng; Edge dùng channel `msedge` của máy. Chromium là mặc định hiện tại.

`test:e2e:chrome` dùng Google Chrome đã cài trên máy (`channel: chrome`), mở cửa sổ và chạy từng check UI với một worker. Mặc định làm chậm mỗi thao tác 500 ms; có thể đặt `E2E_SLOW_MO_MS` trong cấu hình local để thay đổi. Lỗi sản phẩm phát hiện từ lần chạy này được ghi trong [DEFECTS.md](DEFECTS.md). Setup và cleanup vẫn chạy qua API để tạo/thu hồi đúng phiên test và đối chiếu dữ liệu.

## Cấu hình và tài khoản

Sao chép `.env.e2e.example` thành `.env.e2e.local`, điền URL frontend/API và ba tài khoản ứng với quyền **thực tế trong chuyến đi**. Biến `E2E_REFERENCE_TRIP_ID` ưu tiên hơn tên, giúp không nhầm khi chuyến đi đổi tên hoặc có nhiều tên trùng nhau.

Mật khẩu không có tiền tố `VITE_`, không được import vào mã frontend. `.env.e2e.local`, `e2e/.auth/`, `test-results/`, `playwright-report/` đều bị Git bỏ qua. Không dùng tài khoản test để thực hiện các thử nghiệm đổi mật khẩu, logout-all hoặc khóa tài khoản trong bộ khởi đầu.

Setup đăng nhập bằng API thật, kiểm tra ba membership và ghi storage state riêng theo vai trò. Browser đọc các state này để mở phiên tương ứng. Test login UI tự đăng nhập qua form và tự đóng đúng phiên do nó tạo. Teardown đối chiếu hash dữ liệu chuyến đi/thành viên/lịch trình/tài chính trước và sau, rồi logout đúng session của mỗi vai trò, không thu hồi các phiên khác của người dùng. File token được xóa sau khi logout thành công; nếu lỗi mạng, giữ file ignored để xử lý phiên còn lại.

Trace bị tắt cho setup/cleanup và test nhập mật khẩu thật. Các trace còn lại có thể chứa token từ request đang đăng nhập; chỉ lưu và xem tại máy, không commit hoặc công khai thư mục kết quả.

## Dữ liệu đang dùng

Chuyến tham chiếu chỉ được **đọc**: không đổi tên, ngày, quyền, chi phí, bình chọn hay ảnh. Mở album không upload, xóa hoặc tải ảnh về; mở nhật ký chỉ GET và refresh. Xem thông báo qua API không đánh dấu đã đọc.

Factory `e2e/support/fixtures.ts` đã được chuẩn bị cho các test ghi dữ liệu: tạo chuyến mới có tên `E2E_<UUID>` và chỉ dọn ID do chính POST của fixture trả về. Nó từ chối xóa chuyến tham chiếu. Mặc định `E2E_ALLOW_FIXTURE_WRITES=false`, nên test ghi dữ liệu được báo skip/Blocked; chưa tạo dữ liệu mới trên database hiện tại.

Sau khi chọn một backend/database dành riêng cho test, có thể đặt `E2E_ALLOW_FIXTURE_WRITES=true`. Không đổi biến này để thử các thao tác ghi trên chuyến tham chiếu. Factory hiện tạo chuyến của organizer; các fixture nhóm nhiều người, tài chính và album cần được bổ sung trước khi chạy những bộ tương ứng.

## Đối chiếu Excel

`e2e/cases/catalog.json` được nhập từ `ViGo_Test_Cases_Chi_Tiet.xlsx`: 296 case và 52 mục chưa chốt. Giữ cả precondition, dữ liệu, bước thực hiện, tiêu chí và trạng thái lịch sử, không sửa workbook gốc. Tài liệu Excel được xử lý như dữ liệu test, không phải script hoặc chỉ dẫn thực thi lệnh.

Để nhập lại khi workbook thay đổi (Windows, chỉ áp dụng execution policy cho tiến trình lệnh này):

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ./e2e/tools/import-test-cases.ps1 -WorkbookPath "C:/duong-dan/ViGo_Test_Cases_Chi_Tiet.xlsx"
```

Test được gắn annotation `case` với `VIGO-...|full` khi đã kiểm tra toàn bộ tiêu chí của case đó, hoặc `|partial` khi chỉ kiểm tra một phần. Sau khi chạy:

- `playwright-report/index.html`: kết quả từng check, screenshot và trace khi lỗi.
- `playwright-report/excel-cases.csv`: mở bằng Excel để đối chiếu từng mã case.
- `playwright-report/excel-cases.json`: dữ liệu chi tiết, hash workbook và các check liên quan.

Chỉ đánh Pass khi các check `full` đã chạy đạt và tiêu chí không còn chờ xác nhận. Check thành công một phần không tự biến thành Pass cho cả case. 52 mục chờ quyết định vẫn là Blocked; case chưa có test chạy vẫn Not Run. `previousStatus` là lịch sử của workbook, khác kết quả lần chạy hiện tại. Số check Playwright không phải số case Excel đã hoàn thành.

## Những phần chưa đủ điều kiện

- Admin đọc từ `.env.e2e.local` và đã xác minh đăng nhập. Các case ngoài nhóm dùng một tài khoản USER hiện có không được thêm vào chuyến E2E đó; không nâng quyền tài khoản.
- Chưa có hộp thư test hoặc quyền hỗ trợ Google để chạy các luồng xác minh/khôi phục mật khẩu/OAuth thật.
- Thao tác ghi/xóa và thu hồi membership được kiểm tra trên chuyến E2E mới, có biên nhận sở hữu. Chưa có database riêng để tiêm lỗi hoặc chạy migration/khôi phục; không thử các lỗi đó trên dữ liệu dùng chung.
- Chưa có quyết định cho 52 mục chưa chốt trong workbook.
- Chưa có bộ dữ liệu đối chứng đầy đủ cho gợi ý ẩm thực, rounding tài chính, migration Goong hoặc 15 người đồng thời.
- Chưa có môi trường triển khai để chạy các case Vercel/Render/Atlas, khởi động lại dịch vụ và nghiệm thu hạ tầng.

Những phần trên cần đợt test riêng. Không đánh Pass bằng mock thay cho dịch vụ thật khi case yêu cầu tích hợp xuyên suốt.

## Suite theo từng sheet và ghi Excel

`npm.cmd run test:workbook` mở Chrome thật, có ghi dữ liệu thử. Chỉ chạy trên môi trường/tài khoản test đã được phép; suite tạo và dọn chuyến/mẫu `E2E_...`, không sửa chuyến tham chiếu. Lọc một sheet, ví dụ: `npm.cmd run test:workbook -- --grep VIGO-ITIN-`. Trên Windows, nếu biểu thức có dấu `|`, dùng trực tiếp `node node_modules/@playwright/test/cli.js test -c playwright.workbook.config.ts --project=workbook-chrome --grep 'VIGO-(UI|ITIN|VOTE)-'` để tránh lớp shell của npm.cmd tách dấu pipe.

Kết quả tích lũy nằm ở `.qa.local/workbook-run/results.json`, ảnh chụp ở thư mục `evidence` bên cạnh. HTML Playwright chỉ chứa lần chạy mới nhất; không dùng số test trong lần chạy lại để thay tổng case của workbook. Báo cáo, biên nhận dữ liệu thử và phiên đều được Git bỏ qua. Mongo helper chỉ xử lý các ID mới có biên nhận và bảo vệ ID chuyến tham chiếu; ảnh được xóa qua API trước khi dọn metadata.

Sau khi chạy, dùng `e2e/tools/export-workbook-results.py` (cần `openpyxl`) với bản Excel gốc có hash khớp catalog để tạo **file kết quả mới**. Khi đã cập nhật file Downloads, nguồn cho lần xuất sau là bản sao gốc trong `.qa.local/workbook-run/workbooks`, không phải file Downloads đã đổi hash. Công cụ giữ cột A–K, lưu lịch sử cũ riêng, cập nhật L–Q, Tổng quan, Defect Log, CSV và JSON; chưa chạy vẫn là Not Run. `audit-workbook-results.py` đối chiếu độc lập với ledger/bản gốc trước khi sao chép kết quả về file người dùng. Bản sao gốc được giữ ở thư mục riêng để không bị HTML reporter xóa.

Case ALBUM-012 dùng chính sách người dùng xác nhận ngày 13/12/2026: URL ảnh ký sẵn có hạn 5 phút được chấp nhận; API album vẫn cần quyền thành viên. Case E2E-017 dùng Chrome, Edge và Firefox thực tế. DEP-007 kiểm tra bản production build phục vụ local qua Vite preview ở 127.0.0.1:4173; các case đòi Vercel/Render riêng vẫn Blocked khi chưa có URL triển khai.
