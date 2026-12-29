# Đo Lighthouse cho ViGo

Bộ chạy đo production build với backend thật, cho trang công khai, user và admin. Các kết quả nằm trong `.qa.local/lighthouse-2026-12-28/`; không thay các số SSE hoặc kết quả workbook retest.

## Chuẩn bị

- Node >=22.19, Chrome cài trên máy; `lighthouse` và `puppeteer-core` có trong node_modules hoặc cache npm. Bộ chạy dò dependency đã cài, không tự thay package.json/package-lock.json. Có thể đặt `PERF_MODULE_ROOT` trỏ đến thư mục node_modules chứa chúng, và `PERF_CHROME` trỏ đến chrome.exe.
- Backend chạy theo `E2E_API_URL` trong `.env.e2e.local`.
- Tài khoản local: `E2E_ORGANIZER_EMAIL/PASSWORD`, `E2E_MEMBER_EMAIL/PASSWORD`, `E2E_ADMIN_EMAIL/PASSWORD`. Không đưa các giá trị vào báo cáo hoặc Git.
- `PERF_OUTPUT` đổi thư mục kết quả; luôn dùng thư mục mới cho một đợt đo mới. `PERF_ORIGIN` mặc định `http://localhost:4173`.

## Chạy

```powershell
npm.cmd run build
node tools/performance/prepare.mjs --allow-fixtures
```

Lệnh prepare tạo một chuyến đi có tiền tố E2E_LIGHTHOUSE, 3 ngày, 10 hoạt động (9 có địa điểm và 1 bình chọn), 2 thành viên test, 6 khoản chi, 3 bình luận và 3 ảnh lấy từ asset dự án qua Cloudinary thật. Địa điểm được resolve qua API thật. Chỉ tạo/sửa dữ liệu riêng của đợt đo; chuyến đi tham chiếu được đọc. Lịch trình mẫu đã xuất bản được dùng lại để xem; nếu chưa có, tạo mẫu riêng. Cờ `--allow-fixtures` chấp nhận việc tạo các tài nguyên test này mà không sửa `.env.e2e.local`.

Mở production preview trong một terminal riêng:

```powershell
node tools/performance/serve.mjs
```

Sau đó chạy tuần tự, không chạy nhiều Lighthouse cùng lúc:

```powershell
node tools/performance/preflight.mjs
node tools/performance/lighthouse-audit.mjs
node tools/performance/lighthouse-audit.mjs --interactions
node tools/performance/lighthouse-audit.mjs --summarize --capture-summary
python -X utf8 tools/performance/export-report.py
node tools/performance/lighthouse-audit.mjs --cleanup
```

`preflight.mjs` kiểm tra UI thật, route và API có dữ liệu. `lighthouse-audit.mjs` tạo 108 báo cáo navigation: 18 trang × 2 thiết bị × 3 lần. Profile Chrome mới và HTTP cache rỗng cho từng lượt; login được chuẩn bị trước đo và chỉ giữ các key xác thực. Mỗi lượt kiểm tra formFactor và screenEmulation trong JSON gốc. Programmatic API phải nhận `desktopConfig` ở tham số config; cờ preset của CLI không thay thế config này.

Hai màn template hiện đo ở phiên user. `preflight.json` của lần đầu giữ ghi nhận anonymous bị API trips 401. Không đánh giá điểm của màn lỗi như nội dung mẫu đầy đủ.

Nếu bộ chạy bị ngắt, chạy lại cùng thư mục sẽ giữ receipt hợp lệ và tiếp tục phần còn thiếu. Có thể giới hạn với `--target=profile`, `--device=desktop`, `--runs=3`. Không thêm lượt và chọn điểm tốt nhất; sửa nguyên nhân phép đo không hợp lệ rồi ghi rõ lịch sử trước khi chạy lại.

`--interactions` chạy 36 kịch bản: 6 thao tác × 2 viewport × 3 lần. Mỗi kịch bản lưu một Lighthouse timespan và một snapshot, tương ứng thảo luận, phân tích chi tiêu, số dư, album, nhật ký và mở bản đồ. Chúng không có điểm navigation Performance/FCP/LCP; chỉ số sẵn sàng do bộ chạy quan sát là số riêng, không phải INP.

HTML timespan có thể vẫn hiển thị Performance dựa trên các metric phù hợp chế độ tương tác; không so sánh trực tiếp với điểm navigation. Xem [Lighthouse user flows](https://web.dev/articles/lighthouse-user-flows).

`--summarize` đọc lại HTML/JSON gốc, kiểm tra hash, điểm, formFactor, URL và chế độ đo. Chỉ tính trung vị khi có đủ 3 lượt hợp lệ của cùng cấu hình. Lệnh trả exit code 1 nếu còn thiếu lượt; xem audit.json để biết phần thiếu.

Đợt 28/12 ghi nhận 108 báo cáo navigation: 102 không có cảnh báo tải, 6 báo cáo trang chuyến đi có cảnh báo thời gian chờ. Trong cả sáu báo cáo, request chưa kết thúc duy nhất là SSE Fetch `text/event-stream`. Điểm/LCP của hàng có dấu * chỉ dùng chẩn đoán, chưa dùng kết luận hiệu năng tải hoàn chỉnh. `valid` trong audit xác nhận nguồn file, URL, thiết bị và cách tính, không có nghĩa tất cả lượt đều không cảnh báo hoặc tính năng đều Pass. Chi tiết nằm trong `streaming-load-warning-audit.json`.

Sau khi đối soát đủ bộ, export-report.py tạo Word/Excel và bản Markdown trong docs. Lệnh `--cleanup` kiểm tra ID/tên sở hữu rồi xóa đúng ảnh và chuyến đi riêng của đợt đo, không xóa chuyến đi tham chiếu hoặc mẫu có sẵn; sau đó kết thúc ba phiên API do bộ đo tạo. Không cleanup trước khi hoàn thành các lượt bổ sung.

## Bằng chứng

- `SUMMARY.html`: mở trong Chrome, bảng 18 trang để chụp Ảnh 6.6, kèm link từng HTML/JSON.
- `06-lighthouse-summary.png`: ảnh chụp thật bảng tổng hợp được tạo từ report gốc, không phải giao diện Lighthouse dựng lại.
- `REPORT.md`, `summary.json`, `audit.json`: kết quả, trung vị từng chỉ số và đối soát.
- `environment.json`, `coverage.json`: phiên bản source/build, máy, dữ liệu, điều kiện đo và route loại trừ.
- `lighthouse/`: HTML/JSON navigation nguyên gốc, receipt và ảnh màn hình.
- `interactions/`: HTML/JSON timespan, snapshot và ảnh trạng thái mở.
- `navigation-ledger.jsonl`, `interaction-ledger.jsonl`: lịch sử, kể cả lượt không hợp lệ. `configuration-corrections.json` giải thích các lượt Desktop ban đầu bị loại; bản gốc ở `lighthouse/invalid-device`.
- `private/`: session/profile cục bộ; không dùng làm tài liệu báo cáo.

Các điểm chỉ mô tả môi trường đã đo. Không thay kiểm thử chức năng, WCAG thủ công, tải đồng thời, SSE hoặc số đo production. Điểm SEO của trang riêng tư cần được diễn giải theo mục đích truy cập.

Tham khảo: [Lighthouse Performance scoring](https://developer.chrome.com/docs/lighthouse/performance/performance-scoring), [Authenticated pages](https://github.com/GoogleChrome/lighthouse/blob/main/docs/authenticated-pages.md).
