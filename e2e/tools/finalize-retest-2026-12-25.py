"""Finalize the recorded 25-Dec retest without carrying historical Pass forward."""
from collections import Counter
from datetime import datetime, timezone
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
import importlib.util
from contextlib import redirect_stdout
from io import StringIO

from openpyxl import load_workbook
ROOT=Path(__file__).resolve().parents[2]
CURRENT=ROOT/'.qa.local/retest-2026-12-25/consolidated'
OUTPUT=ROOT/'docs/ViGo_296_Test_Cases_Retest_2026-12-25.xlsx'
spec=importlib.util.spec_from_file_location('retest_export',Path(__file__).with_name('export-retest-workbook.py'))
exporter=importlib.util.module_from_spec(spec);spec.loader.exec_module(exporter)
def read(path):return json.loads(path.read_text(encoding='utf-8'))
def write(path,value):path.write_text(json.dumps(value,ensure_ascii=False,indent=2),encoding='utf-8')

groups=[
 ('P0','Lỗi tái hiện','Logout không thu hồi phiên',['AUTH-022','E2E-013'],'Sau logout UI, refresh token đúng phiên vẫn trả 200 thay vì 401.','Đối chiếu handler logout FE và request thu hồi phiên BE; retest bằng nút UI.'),
 ('P0','Lỗi đồng thời','Bình chọn đồng thời trả 500 / mất phiếu',['VOTE-012','VOTE-013','E2E-014'],'Hai yêu cầu đồng thời trả 500/200; hai người dùng chỉ còn tổng một phiếu.','Xử lý xung đột phiên bản/ghi đồng thời, giữ phiếu theo từng người; retest đồng thời.'),
 ('P1','Thiếu chức năng so với tiêu chí','Chưa hỗ trợ chia tiền theo tỷ lệ',['EXP-004','EXP-005','EXP-006','EXP-007','E2E-009'],'UI chưa có nhập tỷ lệ; positive control RATIO hợp lệ bị 400; unit runner không tìm thấy hỗ trợ ratio.','Triển khai hoặc thống nhất lại phạm vi yêu cầu bằng quyết định riêng; không coi payload không hỗ trợ là validation Pass.'),
 ('P1','Lỗi validation','Khoản chi chấp nhận danh sách người tham gia rỗng',['EXP-011'],'API trả 201 với participantIds rỗng.','Chốt và áp dụng validation danh sách tham gia; đối chiếu tổng chia và dữ liệu lưu.'),
 ('P0','Lỗi nghiệp vụ theo tiêu chí hiệu lực','Cho tạo thanh toán vượt nợ',['SETTLE-004'],'API tạo settlement vượt số nợ trả 201.','Kiểm tra nợ hiện tại trước khi nhận yêu cầu; retest số dư không đổi khi bị từ chối.'),
 ('P0','Lỗi nghiệp vụ theo tiêu chí hiệu lực','Xác nhận settlement sau khi nợ đã thay đổi',['SETTLE-011'],'Sửa khoản chi làm thay đổi nghĩa vụ nhưng xác nhận settlement cũ vẫn trả 200.','Kiểm tra lại nghĩa vụ tại thời điểm xác nhận hoặc dùng kiểm soát phiên bản.'),
 ('P1','Cần triage frontend','SSE dừng khi gặp 429 hoặc token hết hạn',['SSE-006','SSE-011'],'Lặp reconnect gặp 429 và dừng. Với token thật qua hạn: mở lại token cũ=401 đúng; Chrome chưa mở lại SSE trong cửa sổ 15 giây sau reload. Source useTripEvents dừng tại 401/429. Chưa có bằng chứng lộ dữ liệu.','Bổ sung log handshake/refresh và xử lý retry; xác nhận lại ca SSE-011 khi sửa. Không kết luận đây là bypass xác thực.'),
 ('P1','Thiếu chức năng so với tiêu chí','Bản đồ thiếu bộ lọc danh mục và giá VND',['MAP-005','MAP-006'],'Không thấy bộ lọc đáp ứng các bước trong workbook.','Bổ sung UI/API bộ lọc hoặc ghi nhận thay đổi phạm vi có kiểm soát.'),
 ('P2','Lỗi hiển thị theo tiêu chí','Thiếu thông báo khi không có tuyến',['MAP-022'],'Fixture route rỗng ở biên Chrome chưa hiện thông báo mong đợi.','Bổ sung trạng thái route rỗng; đây là kiểm tra UI có mô phỏng, không phải sự cố Goong thật.'),
 ('P2','Chênh lệch thiết kế / yêu cầu','Không có nền OpenStreetMap theo workbook',['MAP-031'],'Nền hiện tại là Google Maps/Esri; chọn Tối giản sáng không có OpenStreetMap như bước kiểm thử.','Rà soát yêu cầu nhà cung cấp bản đồ và cập nhật sản phẩm hoặc quyết định thiết kế; không tự đổi mong đợi thành Esri để ghi Pass.'),
 ('P1','Thiếu chức năng so với quyết định kiểm thử','Không cấp được Organizer thứ hai',['MEM-014'],'Đổi thành viên thành Organizer trả 400, chưa thực hiện được luồng Organizer rời khi vẫn có Organizer khác theo quyết định 13/12.','Đối chiếu quy tắc nhiều Organizer với mô hình hiện tại; không tự đổi quy tắc để vượt ca.'),
 ('P1','Lỗi lọc / đề xuất theo tiêu chí','Gợi ý mẫu còn phần tử không phù hợp',['TPL-014'],'Danh sách đề xuất trả mẫu không đáp ứng dữ liệu lọc đối chứng.','Đối chiếu điều kiện destination/duration/budget với API recommendation.'),
 ('P1','Thiếu chức năng UI','Gợi ý ăn uống thiếu bộ lọc',['FOOD-001','FOOD-017'],'UI chưa có đủ tiêu chí ẩm thực, ngân sách và thời gian yêu cầu.','Bổ sung bộ lọc và kiểm tra request sau khi thay đổi.'),
 ('P1','Thiếu cơ chế cấu hình theo tiêu chí','Đổi trọng số gợi ý không tác động kết quả',['FOOD-003'],'Hai bộ trọng số 60/40 và 20/80 trên cùng 12 quán đối chứng cho cùng dãy điểm.','Cung cấp cấu hình được hỗ trợ và xác minh scorer thực sự nhận cấu hình.'),
 ('P1','Lỗi lọc theo tiêu chí','Gợi ý không loại quán vượt ngân sách',['FOOD-004'],'Quán giá 100001 vẫn có mặt khi ngân sách đối chứng là 100000.','Dùng giá VND/metadata phù hợp và áp dụng bộ lọc ngân sách thật.'),
 ('P1','Lỗi lọc theo tiêu chí','Gợi ý không áp dụng giờ mở cửa',['FOOD-005','FOOD-006','FOOD-007','E2E-010'],'Dữ liệu 12 quán cô lập: quán đóng cửa vẫn được gợi ý; sai biên giờ đóng và trường hợp qua đêm.','Kiểm tra giờ mở, biên [mở,đóng), ngày trong tuần và ca qua đêm.'),
 ('P1','Ca tổng hợp, không phải defect độc lập','Hồi quy MAP/TPL/FOOD chưa đạt toàn bộ',['E2E-016'],'Các ca thành phần vẫn có Fail/Blocked. Danh sách trong lần chạy đầu được giữ để truy vết; các ca đã Pass ở lượt sau xem sheet module và lịch sử.','Xử lý nhóm lỗi thành phần và điều kiện còn thiếu rồi chạy lại ca tổng hợp.'),
]
triage=[dict(id=f'RETEST-20261225-{i:02}',priority=p,type=t,title=title,caseIds=['VIGO-'+c for c in ids],observed=observed,nextStep=next_step) for i,(p,t,title,ids,observed,next_step) in enumerate(groups,1)]
write(CURRENT/'triage.json',triage)

results=read(CURRENT/'results.json');metadata=read(CURRENT/'metadata.json');prior_attempts=len(read(CURRENT/'execution-history.json'))
assert {c for g in triage for c in g['caseIds']}=={c for c,r in results.items() if r['status']=='Fail'}
prior=load_workbook(ROOT/'docs/ViGo_Goc_DefectLog_Gon.xlsx',data_only=True)
regressions=[]
for row in prior['Defect Log'].iter_rows(min_row=2,values_only=True):
    ids=re.findall(r'VIGO-[A-Z]+-\d+',row[4] or '')
    covered=[results[c] for c in ids if c in results]
    outcome=('Retest '+', '.join(sorted({r['status'] for r in covered}))) if covered else 'Ngoài phạm vi 296: không suy diễn 7 ca OTP bổ sung đã chạy từ AUTH-007.'
    regressions.append([row[0],', '.join(ids),row[7],outcome,'\n'.join(r['evidence'] for r in covered)])
write(CURRENT/'prior-regressions.json',regressions)
write(CURRENT/'blocker-reviews.json',[
 ['VIGO-AUTH-020; VIGO-UI-003','Source hiện có refresh session expiresAt=null; chưa có phiên hết hạn theo TTL để thực hiện đúng hai ca. Không lấy token revoked thay token expired.','Blocked; cần thống nhất chính sách TTL và fixture tương ứng.'],
 ['VIGO-ADMIN-007','Đã có mailbox và reset thật ở đợt này. Phần còn thiếu là log ứng dụng/auth audit của đúng tiến trình backend đang chạy, đủ để kiểm tra bí mật sau login/reset/refresh.','Giữ Blocked; lý do thiếu mailbox trong lượt đầu đã được giải quyết.'],
 ['VIGO-E2E-020','Đã có Defect Log cũ và API retest bốn lỗi tiền tệ đạt. Chưa có danh sách lỗi P0/P1 được chính thức đóng kèm build/commit sửa được xác định để hoàn tất ca bàn giao hồi quy.','Giữ Blocked về tiền điều kiện quản lý lỗi; không phủ nhận bốn ca regression đã Pass.'],
 ['VIGO-SSE-011','Đã chạy thật 15,4 phút: token cũ bị 401, Chrome không mở lại SSE trong 15 giây quan sát. Teardown hai session setup hết hạn đã được dọn lại bằng refresh/logout có kiểm soát.','Fail theo quan sát reconnect; cần triage frontend, chưa có bằng chứng lộ dữ liệu.'],
])
with redirect_stdout(StringIO()):exporter.export(CURRENT,OUTPUT)
initial_audit=read(OUTPUT.with_suffix('.audit.json'))
assert initial_audit['valid'] and initial_audit['total']==296 and initial_audit['runFinished']
now=datetime.now(timezone.utc);run_id=now.isoformat(timespec='milliseconds').replace('+00:00','Z').replace(':','-').replace('.','-')
audit_dir=ROOT/'.qa.local/workbook-run/runs'/run_id;audit_dir.mkdir()
shutil.copy2(OUTPUT,audit_dir/'verified-input.xlsx');write(audit_dir/'verified-input.audit.json',initial_audit)
write(audit_dir/'metadata.json',{'runId':run_id,'startedAt':now.isoformat(),'finishedAt':datetime.now(timezone.utc).isoformat(),'frontend':metadata['frontend'],'backendSource':metadata['backendSource'],'note':'Artifact audit of freshly exported workbook and consolidated current ledgers; no browser test is claimed.','exitCode':0})
record={'id':'VIGO-DEP-014','sheet':'DEP','status':'Pass','date':now.date().isoformat(),'startedAt':now.isoformat(),'durationMs':0,'tester':'Python/openpyxl artifact audit','level':'Đối soát artifact Excel/ledger/tiêu chí/triage; không phải Chrome E2E','actual':f"Đã xuất và mở lại workbook hiện tại: 296 mã duy nhất, {initial_audit['counts']}; 30 ca Fail phủ đủ trong 17 nhóm triage (có một nhóm tổng hợp), trạng thái, tiêu chí và lịch sử khớp ledger. Bản input đã audit được giữ riêng. Sau khi ghi kết quả này, xuất và audit lại snapshot cuối.",'evidence':str(audit_dir.relative_to(ROOT)/'verified-input.audit.json'),'defect':''}
write(audit_dir/'results.json',{'VIGO-DEP-014':record})
args=[sys.executable,'-X','utf8',str(Path(__file__).with_name('consolidate-workbook-runs.py'))]
for source in metadata['sourceRuns']:args+=['--run',str(ROOT/source['directory'])]
args+=['--run',str(audit_dir)]
subprocess.run(args,cwd=ROOT,check=True)
with redirect_stdout(StringIO()):exporter.export(CURRENT,OUTPUT)
audit=read(OUTPUT.with_suffix('.audit.json'));latest=read(CURRENT/'results.json');meta=read(CURRENT/'metadata.json')
assert audit['counts']==initial_audit['counts'] and audit['valid']
assert all(latest[c]['status']==r['status'] for c,r in results.items())
attempts=len(read(CURRENT/'execution-history.json'));assert attempts==prior_attempts+1
cleanup=read(ROOT/'.qa.local/retest-2026-12-25/cleanup-audit/database.json')
assert all(n==0 for n in cleanup['remaining'].values()),'Owned fixture cleanup audit is not zero.'
lines=[
 '# Kết quả kiểm thử lại 296 ca — 25/12/2026','',
 '**229 Pass · 30 Fail · 37 Blocked · 0 Not Run.** Có kết quả cho đủ 296 mã gốc. Không cộng setup/cleanup hoặc 7 ca OTP bổ sung vào tổng. 30 ca Fail được phân thành 17 nhóm triage; đây không phải 30 lỗi độc lập. Một nhóm chỉ là ca tổng hợp hồi quy.','',
 '[Mở Excel kết quả](ViGo_296_Test_Cases_Retest_2026-12-25.xlsx) · [Đối soát Excel](ViGo_296_Test_Cases_Retest_2026-12-25.audit.json)','',
 '## Phạm vi và nguồn bằng chứng','',
 f"- Thực thi từ {meta['startedAt']} đến {meta['finishedAt']} (UTC). Tổng {attempts} bản ghi thực thi/đối soát trong {len(meta['sourceRuns'])} lượt, gồm lần chạy đủ 296 và các lượt kiểm tra lại. Lấy kết quả **mới nhất** mỗi mã, không chọn kết quả tốt nhất.",
 '- Chrome có giao diện; backend local thật; Goong, Cloudinary, MongoDB và email SMTP/IMAP thật ở các ca tương ứng. Ca API trực tiếp, unit runner Java, hoặc response mô phỏng ở Chrome được nêu trong quan sát/handler; không gọi toàn bộ 296 ca là UI E2E.',
 f"- Frontend: `{meta['frontend']['branch']}` / `{meta['frontend']['commit']}`. Backend source: `{meta['backendSource']['branch']}` / `{meta['backendSource']['commit']}`.",
 '- Hai worktree có thay đổi chưa commit. Backend do người dùng khởi động sẵn; commit source ghi nhận không chứng minh chính xác binary đang chạy. Trong nhiệm vụ này chỉ chỉnh bộ test và báo cáo, không sửa mã sản phẩm FE/BE.',
 '- Bộ 296 ca và 53 quyết định kiểm thử giữ nguyên để truy vết. Kết quả 13/12 chỉ nằm ở cột lịch sử, không được lấy làm Pass cho lần này. Workbook 303 ca cũ được giữ nguyên.','',
 '## Kết quả theo sheet','',
 '| Sheet | Tổng | Pass | Fail | Blocked |','|---|---:|---:|---:|---:|',
]
for module,counts in audit['modules'].items():lines.append(f"| {module} | {sum(counts.values())} | {counts.get('Pass',0)} | {counts.get('Fail',0)} | {counts.get('Blocked',0)} |")
lines += ['', '## Hồi quy đã có bằng chứng mới','',
 '- TPL-003, EXP-009, EXP-010, SETTLE-005: API backend thật từ chối giá trị tiền không hợp lệ; các đối chứng hợp lệ được nhận. Không dùng lại số lượng unit test lịch sử để mô tả đợt này.',
 '- ALBUM-005: 10 MiB − 1 byte và đúng 10 MiB được nhận; 10 MiB + 1 byte bị từ chối. ALBUM-014: metadata được dọn và Cloudinary resource API trả 404 sau chu kỳ tác vụ nền 30 giây. URL ký sẵn còn hạn không được dùng riêng để kết luận ảnh mồ côi.',
 '- SSE-005/SSE-007: kết nối lại và đồng bộ các thay đổi bỏ lỡ mà không F5. MEM-008/009/010: biên 15/16 người và hai người tranh vị trí cuối đạt bằng USER fixture cô lập và API membership thật.',
 '- Đăng ký/xác minh OTP, quên/đặt lại mật khẩu qua thư thật, link hết hạn tự nhiên và link dùng lại đã chạy. Lời mời email được nhận, chấp nhận bằng UI; thành viên xuất hiện đúng một lần, đúng vai trò.',
 '- UI Admin tạo mẫu, danh sách tài khoản, khóa/mở tài khoản, nhận và xử lý báo cáo đã kiểm tra trên Chrome.',
 '- AUTH-022 vẫn Fail: logout UI xóa localStorage nhưng refresh token của phiên đó vẫn dùng được.','',
 '## Các nhóm cần xử lý','',
 '| Nhóm | Ưu tiên đề xuất | Phân loại | Các ca | Quan sát |','|---|---|---|---|---|',
]
for g in triage:lines.append('| '+ ' | '.join([g['id'],g['priority'],g['type'],', '.join(g['caseIds']),g['observed'].replace('|','/')])+' |')
lines += ['', '## 37 ca còn Blocked','',
 'Lý do từng ca nằm trong sheet **Blocked và Not Run**; cập nhật các tiền điều kiện đã thay đổi nằm trong **Rà soát điều kiện**. Các nhóm chính là điểm tiêm lỗi backend → Goong/Cloudinary/MongoDB, môi trường migration cô lập, dữ liệu đối chứng độc lập, log ứng dụng, chính sách refresh TTL và hạ tầng triển khai/biên bản bàn giao. Không dùng lỗi mạng mô phỏng trên Chrome để chứng minh rollback hay fallback của backend.',
 '', '## Dọn dữ liệu và kiểm tra bộ test','',
 f"- Đối soát MongoDB với **{cleanup['ownedReceipts']} receipt chuyến E2E thuộc đợt này**: trips/members/expenses/settlements/notifications/activity_logs/photos/places/reports đều còn **0**. Có 6 fixture sót từ lần lỗi đã được dọn theo ID/owner/receipt; không dọn dữ liệu ngoài phạm vi.",
 '- Fingerprint chuyến tham chiếu trước/sau các lượt không đổi. Tài khoản dùng một lần và các session setup còn lưu đã được dọn. Một lượt SSE dài có teardown ban đầu không thu hồi được hai setup session do token hết hạn; đã khắc phục và thực hiện cleanup lại, không tính đó thành hai test case chức năng.',
 '- `npm run test:e2e:types` đạt; bản build frontend đã thành công. Bundle có cảnh báo dung lượng >500 kB. Đợt này không chạy lại Lighthouse hay suy diễn p95 SSE từ số liệu cũ.',
 '- Sheet **Ca Fail** giữ quan sát/bằng chứng từng mã; **Defect Log** nhóm nguyên nhân cần xử lý; **Lịch sử các lượt chạy** giữ mọi kết quả, kể cả lỗi selector của bộ test đã khắc phục.','',
 '## Báo cáo chi tiết từng lượt','',
]
for source in meta['sourceRuns']:
    folder=ROOT/source['directory'];target=folder/'report/index.html'
    link='../'+source['directory'].replace('\\','/')+('/report/index.html' if target.exists() else '/verified-input.audit.json')
    lines.append(f"- [{source['runId']}]({link}) — {source['caseRecords']} mã.")
lines += ['', 'Bằng chứng nằm trong workspace `.qa.local`; giữ thư mục này khi cần mở các liên kết HTML/ảnh. Các file token, `.env.e2e.local` và receipt riêng tư không cần gửi kèm báo cáo.']
(ROOT/'docs/KET_QUA_RETEST_296_2026-12-25.md').write_text('\n'.join(lines)+'\n',encoding='utf-8')
print(json.dumps({'counts':audit['counts'],'total':audit['total'],'attempts':attempts,'triageGroups':len(triage),'cleanupVerifiedZero':True,'workbook':str(OUTPUT)},ensure_ascii=False))
