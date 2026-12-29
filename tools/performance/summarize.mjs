import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { dependencies, hash, json, openBrowser, output, save } from './common.mjs';

const environment = json(join(output, 'environment.json')); const coverage = json(join(output, 'coverage.json'));
const reportFolder = join(output, 'lighthouse'); const flowFolder = join(output, 'interactions');
const median = values => { const a = values.filter(v => typeof v === 'number' && Number.isFinite(v)).sort((a, b) => a - b); return a.length ? a[Math.floor(a.length / 2)] : null; };
const h = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const number = (value, digits = 0) => value === null || value === undefined ? '—' : Number(value).toLocaleString('vi-VN', { minimumFractionDigits: digits, maximumFractionDigits: digits });
const rows = []; const verified = []; const errors = []; const issueMap = new Map();
for (const target of coverage.targets) for (const device of coverage.devices) {
  const reports = [];
  let referenceSettings;
  for (let repetition = 1; repetition <= 3; repetition++) {
    const id = `${target.id}-${device}-${repetition}`; const receiptFile = join(reportFolder, id + '.receipt.json');
    if (!existsSync(receiptFile)) { errors.push({ id, reason: 'missing receipt' }); continue; }
    const receipt = json(receiptFile); if (!receipt.valid) { errors.push({ id, reason: receipt.error || 'invalid run' }); continue; }
    const path = join(reportFolder, id + '.json'); const html = join(reportFolder, id + '.html'); const lhr = json(path);
    const settingsKey = JSON.stringify({ formFactor: lhr.configSettings.formFactor, throttlingMethod: lhr.configSettings.throttlingMethod, throttling: lhr.configSettings.throttling, screenEmulation: lhr.configSettings.screenEmulation });
    referenceSettings ??= settingsKey;
    const validation = { jsonHash: hash(path) === receipt.sha256.json, htmlHash: hash(html) === receipt.sha256.html, device: lhr.configSettings.formFactor === device, screen: lhr.configSettings.screenEmulation.mobile === (device === 'mobile'), simulatedPreset: lhr.configSettings.throttlingMethod === 'simulate' && lhr.configSettings.throttling.cpuSlowdownMultiplier === (device === 'mobile' ? 4 : 1), noRuntimeError: !lhr.runtimeError, correctPath: new URL(lhr.finalDisplayedUrl || lhr.finalUrl).pathname === target.path, sameSettingsAcrossRepetitions: referenceSettings === settingsKey };
    for (const [name, expected] of Object.entries(receipt.scores)) if ((lhr.categories[name].score === null ? null : Math.round(lhr.categories[name].score * 100)) !== expected) validation[`score-${name}`] = false;
    for (const [name, expected] of Object.entries(receipt.metrics)) if ((lhr.audits[name]?.numericValue ?? null) !== expected) validation[`metric-${name}`] = false;
    if (Object.values(validation).some(value => !value)) { errors.push({ id, reason: 'raw report failed independent summary verification', validation }); continue; }
    reports.push(receipt); verified.push({ id, fetchTime: lhr.fetchTime, validation, sha256: receipt.sha256, files: receipt.reportFiles, runWarnings: lhr.runWarnings || [] });
    for (const audit of Object.values(lhr.audits)) {
      if (audit.score !== null && audit.score < 1 && audit.scoreDisplayMode !== 'notApplicable' && audit.title && !['manual', 'informative'].includes(audit.scoreDisplayMode)) {
        const issue = issueMap.get(audit.id) || { id: audit.id, title: audit.title, seen: 0, examples: [], savingsBytes: 0, savingsMs: 0 };
        issue.seen++; if (issue.examples.length < 5) issue.examples.push(id);
        issue.savingsBytes = Math.max(issue.savingsBytes, audit.details?.overallSavingsBytes || 0); issue.savingsMs = Math.max(issue.savingsMs, audit.details?.overallSavingsMs || 0);
        issueMap.set(audit.id, issue);
      }
    }
  }
  rows.push({ id: target.id, name: target.name, path: target.path, role: target.role || 'anonymous', device, validRuns: reports.length, complete: reports.length === 3, runScores: reports.map(r => r.scores.performance), medians: reports.length === 3 ? { scores: Object.fromEntries(['performance', 'accessibility', 'best-practices', 'seo'].map(key => [key, median(reports.map(r => r.scores[key]))])), metrics: Object.fromEntries(['first-contentful-paint', 'largest-contentful-paint', 'speed-index', 'total-blocking-time', 'cumulative-layout-shift', 'server-response-time'].map(key => [key, median(reports.map(r => r.metrics[key]))])) } : null, reports: reports.map(r => ({ id: r.id, ...r.reportFiles })), warnings: [...new Set(reports.flatMap(r => r.runWarnings))] });
}
const flows = []; const flowVerified = [];
if (existsSync(flowFolder)) {
  const plan = json(join(output, 'interaction-plan.json'));
  for (const scenario of plan.scenarios) for (const device of plan.devices) {
    const reports = [];
    for (let repetition = 1; repetition <= 3; repetition++) {
      const id = `${scenario.id}-${device}-${repetition}`; const receipt = join(flowFolder, id + '.receipt.json');
      if (!existsSync(receipt)) { errors.push({ id, type: 'interaction', reason: 'missing receipt' }); continue; }
      const record = json(receipt); if (!record.valid) { errors.push({ id, type: 'interaction', reason: record.error || 'invalid' }); continue; }
      const checks = Object.entries(record.sha256).map(([suffix, sha256]) => hash(join(flowFolder, id + '.' + suffix)) === sha256);
      const span = json(join(flowFolder, id + '.timespan.json')); const snap = json(join(flowFolder, id + '.snapshot.json'));
      checks.push(span.gatherMode === 'timespan', snap.gatherMode === 'snapshot', !span.runtimeError, !snap.runtimeError, span.configSettings.formFactor === device, snap.configSettings.formFactor === device);
      if (checks.some(value => !value)) { errors.push({ id, type: 'interaction', reason: 'raw flow verification failed' }); continue; }
      reports.push(record); flowVerified.push({ id, sha256: record.sha256, startedAt: record.startedAt, completedAt: record.completedAt });
    }
    flows.push({ id: scenario.id, name: scenario.name, device, validRuns: reports.length, complete: reports.length === 3, actionReadyMs: reports.length === 3 ? median(reports.map(r => r.actionReadyMs)) : null, accessibility: reports.length === 3 ? median(reports.map(r => r.snapshotScores.accessibility)) : null, bestPractices: reports.length === 3 ? median(reports.map(r => r.snapshotScores['best-practices'])) : null, tbtMs: reports.length === 3 ? median(reports.map(r => r.metrics['total-blocking-time'])) : null, cls: reports.length === 3 ? median(reports.map(r => r.metrics['cumulative-layout-shift'])) : null });
  }
}
const completeNavigation = verified.length === coverage.plannedNavigationAudits && rows.every(r => r.complete);
const navigationWithWarnings = verified.filter(r => r.runWarnings.length > 0);
for (const row of rows) row.formalPerformanceConclusionEligible = row.complete && row.warnings.length === 0;
const plannedInteractions = existsSync(join(output, 'interaction-plan.json')) ? json(join(output, 'interaction-plan.json')).plannedAudits : 36;
const completeInteractions = flowVerified.length === plannedInteractions && flows.length > 0 && flows.every(r => r.complete);
const summary = { generatedAt: new Date().toISOString(), environment, plannedNavigationAudits: coverage.plannedNavigationAudits, verifiedNavigationAudits: verified.length, navigationWithoutWarnings: verified.length - navigationWithWarnings.length, navigationWithWarnings: navigationWithWarnings.length, completeNavigation, plannedInteractionMeasurements: plannedInteractions, verifiedInteractionMeasurements: flowVerified.length, completeInteractions, rows, flows, exclusions: coverage.exclusions, issues: [...issueMap.values()].sort((a, b) => b.seen - a.seen), errors, aggregation: 'Independent median of exactly three captured, technically valid runs; medians with load warnings are diagnostic only and excluded from formal performance conclusions.', configurationCorrections: existsSync(join(output, 'configuration-corrections.json')) ? json(join(output, 'configuration-corrections.json')) : null };
save(join(output, 'summary.json'), summary);
if (existsSync(join(output, 'interaction-setup-corrections.json'))) {
  summary.interactionSetupCorrections = json(join(output, 'interaction-setup-corrections.json'));
  save(join(output, 'summary.json'), summary);
}
save(join(output, 'audit.json'), { checkedAt: summary.generatedAt, valid: completeNavigation && completeInteractions && !errors.length, validMeaning: 'Artifact provenance, device, URL, score and mode verification; not a declaration of warning-free page loads or functional Pass.', verifiedNavigationAudits: verified.length, navigationWithoutWarnings: summary.navigationWithoutWarnings, navigationWithWarnings: summary.navigationWithWarnings, verifiedInteractionMeasurements: flowVerified.length, verified, flowVerified, errors });
const chrome = json(join(reportFolder, verified[0].id + '.receipt.json')).browserVersion;
const dates = [...verified.map(r => r.fetchTime), ...flowVerified.flatMap(r => [r.startedAt, r.completedAt])].sort();
const date = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Bangkok' }).format(new Date(dates[0]));
const overview = coverage.targets.map(target => ({ target, mobile: rows.find(r => r.id === target.id && r.device === 'mobile'), desktop: rows.find(r => r.id === target.id && r.device === 'desktop') }));
const md = [
  `# Kết quả Lighthouse mở rộng — ${date}`,
  '',
  `Đã đối soát **${verified.length}/${coverage.plannedNavigationAudits} lượt navigation** cho **${coverage.targets.length} trang × 2 thiết bị × 3 lần**. Trạng thái đủ bộ: **${completeNavigation ? 'Đủ' : 'Chưa đủ'}**. Ngoài ra có **${flowVerified.length}/${plannedInteractions} lượt đo tương tác**, mỗi lượt gồm timespan và snapshot; đây là các chế độ khác, không cộng vào số navigation.`,
  '',
  `**Chất lượng số đo: ${summary.navigationWithoutWarnings} báo cáo không có cảnh báo tải; ${summary.navigationWithWarnings} báo cáo của trang chuyến đi có cảnh báo hết thời gian chờ.** Sáu báo cáo này chỉ còn request SSE Fetch text/event-stream chưa kết thúc; các request khác đã hoàn thành. Giữ nguyên cảnh báo của công cụ. Điểm và LCP có dấu * chỉ dùng chẩn đoán, chưa dùng kết luận hiệu năng tải hoàn chỉnh hoặc công bố đạt ngưỡng. Xem streaming-load-warning-audit.json.`,
  '',
  `Thời gian báo cáo gốc: ${dates[0]} đến ${dates.at(-1)} (UTC); ngày trình bày theo Asia/Bangkok.`,
  '',
  `Môi trường: ${chrome}; Lighthouse ${environment.lighthouse}; Node ${environment.node}; ${environment.cpu}; RAM ${environment.memoryGiB} GiB; ${environment.platform} ${environment.release}.`,
  '',
  `Frontend: nhánh ${environment.frontend.branch}, commit ${environment.frontend.commit}. Backend: nhánh ${environment.backend.branch}, commit ${environment.backend.commit}; chạy JAR có SHA-256 ghi trong environment.json. Build production bằng npm.cmd run build, phục vụ qua Vite preview tại ${environment.origin}, proxy API thật.`,
  '',
  `Dữ liệu tổng hợp tạo riêng qua API thật: ${environment.data.days} ngày, ${environment.data.activities} hoạt động, ${environment.data.members} thành viên, ${environment.data.places} địa điểm, ${environment.data.expenses} khoản chi, ${environment.data.comments} bình luận, ${environment.data.photos} ảnh (${environment.data.photoBytes} byte). Đây là fixture để đo tải UI, không phải chuyến đi thực của khách hàng. Lịch trình mẫu lấy từ bản đã xuất bản; các trang admin dùng dữ liệu thực đang có. Lịch sử chuyến đi có thể hiện trạng thái rỗng nếu tài khoản chưa có chuyến hoàn thành; không suy rộng thành kiểm thử danh sách lịch sử lớn.`,
  '',
  '## Phương pháp và phạm vi',
  '',
  '- Mỗi navigation dùng Chrome profile mới và HTTP cache rỗng; chỉ chèn trạng thái đăng nhập thật trước phép đo. Tắt reset storage của Lighthouse để giữ phiên, không giữ cache/React Query giữa các lượt.',
  '- Dùng cấu hình mobile mặc định và desktopConfig của Lighthouse, throttlingMethod=simulate. Đối soát formFactor, screenEmulation và các điểm trong từng JSON gốc.',
  '- Mỗi trang/thiết bị chạy ba lần, tuần tự; tính trung vị riêng từng điểm và chỉ số. Không chọn lần có điểm cao nhất. Không tính trung vị nếu thiếu ba lượt hợp lệ.',
  '- Navigation chỉ được nhận khi đúng URL, nội dung trang hiện được và API thiết yếu trả 200 cho màn hình có dữ liệu. Lỗi JavaScript/API/phụ thuộc vẫn được giữ trong receipt và báo cáo; Lighthouse không thay kiểm thử chức năng.',
  '- Đây là phép đo lab trên localhost, backend local kết nối MongoDB Atlas và provider thật. Không suy rộng thành số đo production, tải đồng thời, INP thực địa hoặc kết quả SSE.',
  '- Điểm SEO của trang nội bộ sau đăng nhập chỉ lưu theo công cụ; không dùng để kết luận khả năng lập chỉ mục của nội dung riêng tư.',
  '',
  '## Bảng chụp Ảnh 6.6 — trung vị Lighthouse Performance',
  '',
  '| Trang | Phiên | Mobile | Desktop | LCP Mobile (ms) | LCP Desktop (ms) | Số lượt hợp lệ M/D |',
  '|---|---|---:|---:|---:|---:|---|',
  ...overview.map(({ target, mobile, desktop }) => `| ${target.name}${mobile.warnings.length || desktop.warnings.length ? ' *' : ''} | ${target.role || 'anonymous'} | ${number(mobile.medians?.scores.performance)}${mobile.warnings.length ? '*' : ''} | ${number(desktop.medians?.scores.performance)}${desktop.warnings.length ? '*' : ''} | ${number(mobile.medians?.metrics['largest-contentful-paint'])} | ${number(desktop.medians?.metrics['largest-contentful-paint'])} | ${mobile.validRuns}/3; ${desktop.validRuns}/3 |`),
  '',
  '* Trang chuyến đi có 6/6 lượt cảnh báo thời gian chờ tải. Các trung vị ở hàng này chỉ dùng chẩn đoán. Phép đo giữ nguyên luồng SSE thực và cấu hình ghi trong environment.json.',
  '',
  '## Toàn bộ điểm và chỉ số theo thiết bị',
  '',
  '| Trang | Thiết bị | Performance 3 lượt | P trung vị | Accessibility | Best Practices | SEO | FCP (ms) | LCP (ms) | TBT (ms) | CLS |',
  '|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|',
  ...rows.map(r => `| ${r.name} | ${r.device} | ${r.runScores.join(' / ')} | ${number(r.medians?.scores.performance)} | ${number(r.medians?.scores.accessibility)} | ${number(r.medians?.scores['best-practices'])} | ${number(r.medians?.scores.seo)} | ${number(r.medians?.metrics['first-contentful-paint'])} | ${number(r.medians?.metrics['largest-contentful-paint'])} | ${number(r.medians?.metrics['total-blocking-time'])} | ${number(r.medians?.metrics['cumulative-layout-shift'], 4)} |`),
  '',
  '## Các trạng thái trong trang chuyến đi',
  '',
  'Các thao tác được thực hiện thật sau khi mở trang chuyến đi. Timespan đo khoảng tương tác đã ghi; snapshot kiểm tra trạng thái đang mở. Không gán điểm tải trang Performance/FCP/LCP cho các trạng thái cùng URL. Nếu HTML timespan có điểm Performance, không so sánh điểm đó trực tiếp với navigation vì các metric áp dụng khác nhau. Thời gian sẵn sàng bên dưới do bộ chạy quan sát từ lúc click tới điều kiện DOM/ảnh của kịch bản, có chi phí điều phối; không phải INP và không phải metric Lighthouse.',
  '',
  '| Thao tác | Thiết bị | Lượt hợp lệ | Sẵn sàng trung vị (ms) | Accessibility snapshot | Best Practices snapshot | TBT timespan (ms) | CLS timespan |',
  '|---|---|---:|---:|---:|---:|---:|---:|',
  ...flows.map(r => `| ${r.name} | ${r.device} | ${r.validRuns}/3 | ${number(r.actionReadyMs)} | ${number(r.accessibility)} | ${number(r.bestPractices)} | ${number(r.tbtMs)} | ${number(r.cls, 4)} |`),
  '',
  '## Ghi nhận trong quá trình đo',
  '',
  '- Hai trang mẫu ở phiên anonymous không vượt qua kiểm tra tiền điều kiện: shell gọi /api/trips trả 401 và nội dung mẫu chưa tải được. Kết quả preflight ban đầu được giữ; bảng này đo hai trang mẫu trong phiên user đã đăng nhập. Đây là vấn đề cần kiểm tra riêng, không được xem là lỗi Lighthouse.',
  '- Ba lượt Desktop ban đầu dùng nhầm cấu hình mobile vì API lập trình không áp dụng cờ preset của CLI. Chúng được lưu ở lighthouse/invalid-device, loại khỏi trung vị và chạy lại bằng desktopConfig. Một lượt đang chạy bị ngắt khi sửa cấu hình, không có báo cáo hợp lệ và không được tính. Xem configuration-corrections.json.',
  '- Ba lượt thử tương tác bị loại do selector bộ đo: dialog HTML, heading ẩn ở mobile và nút biểu tượng dùng aria-label trên Desktop. Sửa selector rồi chạy lại, không sửa ứng dụng và không ghi thành lỗi sản phẩm. Receipt cũ nằm ở interactions/invalid-setup, chi tiết trong interaction-setup-corrections.json; hai lượt đang thiết lập bị ngắt không được tính.',
  ...summary.issues.slice(0, 12).map(issue => `- ${issue.id}: ${issue.title}; xuất hiện trong ${issue.seen} báo cáo. Ví dụ: ${issue.examples.join(', ')}.`),
  '',
  '## Các route không tính thêm thành trang tải độc lập',
  '',
  ...coverage.exclusions.map(x => `- ${x.path}: ${x.reason}`),
  '',
  '## Bằng chứng và cách mở',
  '',
  '- SUMMARY.html: bảng tổng hợp có liên kết tới cả ba báo cáo HTML/JSON của từng cấu hình. Ảnh tổng hợp là ảnh chụp trang này, không phải giao diện Lighthouse giả lập.',
  '- lighthouse/: HTML/JSON gốc, ảnh trạng thái thực và receipt của từng navigation; interactions/: HTML/JSON timespan và snapshot.',
  '- summary.json: số tổng hợp; audit.json: đối soát SHA-256, điểm, thiết bị, URL và chế độ đo; navigation-ledger.jsonl và interaction-ledger.jsonl giữ lịch sử.',
  '- environment.json và coverage.json: cấu hình môi trường, phiên bản, dữ liệu và phạm vi. private/ chứa phiên và hồ sơ trình duyệt cục bộ, không phải tài liệu báo cáo.',
  '- Dữ liệu fixture được dọn sau khi đủ phép đo; dùng HTML/JSON/ảnh đã lưu để xem lại bằng chứng, không coi URL fixture là URL demo tồn tại lâu dài. cleanup.json ghi kết quả dọn đúng ID sở hữu.',
  '',
  'Phương pháp tham khảo: [Lighthouse Performance scoring](https://developer.chrome.com/docs/lighthouse/performance/performance-scoring), [kiểm tra trang có đăng nhập](https://github.com/GoogleChrome/lighthouse/blob/main/docs/authenticated-pages.md), [Lighthouse user flows](https://web.dev/articles/lighthouse-user-flows).',
];
writeFileSync(join(output, 'REPORT.md'), md.join('\n') + '\n');
const score = (value, warning = false) => `<b class="score ${value === null || value === undefined ? '' : value >= 90 ? 'good' : value >= 50 ? 'average' : 'poor'}">${number(value)}${warning ? '*' : ''}</b>`;
const tableRows = overview.map(({ target, mobile, desktop }) => `<tr><td>${h(target.name)}${mobile.warnings.length || desktop.warnings.length ? ' *' : ''}<small>${h(target.path)} · ${h(target.role || 'anonymous')}${mobile.warnings.length || desktop.warnings.length ? ' · Có cảnh báo tải' : ''}</small></td><td>${score(mobile.medians?.scores.performance, mobile.warnings.length > 0)}</td><td>${score(desktop.medians?.scores.performance, desktop.warnings.length > 0)}</td><td>${number(mobile.medians?.metrics['largest-contentful-paint'])}</td><td>${number(desktop.medians?.metrics['largest-contentful-paint'])}</td><td>${mobile.validRuns}/3 · ${desktop.validRuns}/3</td></tr>`).join('');
const html = `<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>ViGo — Lighthouse ${h(date)}</title><style>body{font:15px/1.5 system-ui,sans-serif;margin:0;background:#f1f5f9;color:#122b39}main{max-width:1360px;margin:24px auto;background:white;padding:28px 34px;border:1px solid #dbe4ea;border-radius:12px}h1{margin:0 0 6px;font-size:25px}h2{font-size:20px;margin-top:30px}.meta{color:#475569;font-size:13px}.banner{padding:12px 16px;background:#e8f5f5;border-left:4px solid #137b86;margin:16px 0}table{border-collapse:collapse;width:100%;font-size:13px}th{background:#155f6a;color:white;text-align:left;padding:10px}td{padding:9px 10px;border-bottom:1px solid #e2e8f0;vertical-align:top}tr:nth-child(even){background:#f8fafc}td:not(:first-child){text-align:center}small{display:block;font-size:11px;color:#64748b;word-break:break-all}.score{display:inline-block;min-width:36px;font-size:17px;border-radius:5px;padding:2px 5px}.good{background:#e5f7ed;color:#086839}.average{background:#fff3d6;color:#8b5000}.poor{background:#fee9e9;color:#af1f1f}a{color:#116c80}details{margin:10px 0}.muted{font-size:12px;color:#64748b}.evidence{font-size:13px}footer{margin-top:22px;border-top:1px solid #cbd5e1;padding-top:12px}@media print{body{background:white}main{margin:0;padding:0;border:0}details,footer{display:none}}</style><main><section id="overview"><h1>ViGo — Kết quả Lighthouse mở rộng · ${h(date)}</h1><div class="meta">Ngày theo Asia/Bangkok · ${h(dates[0])} → ${h(dates.at(-1))} UTC<br>${h(chrome)} · Lighthouse ${h(environment.lighthouse)} · Node ${h(environment.node)}<br>${h(environment.cpu)} · RAM ${environment.memoryGiB} GiB · Windows · production build / Vite preview / API thật<br>FE ${h(environment.frontend.commit.slice(0, 12))} · BE ${h(environment.backend.commit.slice(0, 12))}</div><div class="banner"><b>${verified.length}/${coverage.plannedNavigationAudits} navigation hợp lệ · ${coverage.targets.length} trang × Mobile/Desktop × 3 lần</b><br>Trung vị riêng từng chỉ số, cache trình duyệt rỗng, phiên đăng nhập thật; cấu hình thiết bị được đối soát từ JSON gốc.<br>Dữ liệu chuyến đi riêng: ${environment.data.activities} hoạt động / ${environment.data.expenses} khoản chi / ${environment.data.photos} ảnh. ${flowVerified.length}/${plannedInteractions} phép đo tương tác báo cáo riêng.</div><table><thead><tr><th>Trang / phạm vi đo</th><th>Performance<br>Mobile</th><th>Performance<br>Desktop</th><th>LCP Mobile<br>(ms)</th><th>LCP Desktop<br>(ms)</th><th>Lượt M · D</th></tr></thead><tbody>${tableRows}</tbody></table><p class="muted">Điểm 0–100: xanh ≥90; vàng 50–89; đỏ &lt;50. Điểm và LCP trong bảng là trung vị của từng bộ ba; không phải một báo cáo đơn lẻ. Phép đo lab local, không đại diện production hoặc tải đồng thời.</p></section><h2>Báo cáo gốc từng lượt</h2><div class="evidence">${rows.map(row => `<details><summary>${h(row.name)} · ${row.device} · Performance ${row.runScores.join(' / ')}</summary>${row.reports.map(report => `<p>${h(report.id)}: <a href="${h(report.html)}">HTML Lighthouse</a> · <a href="${h(report.json)}">JSON gốc</a></p>`).join('')}</details>`).join('')}</div><h2>Trạng thái cùng URL — timespan + snapshot</h2><p>Không gán điểm tải trang cho modal/tab. TBT/CLS từ timespan; Accessibility từ snapshot. Thời gian sẵn sàng do bộ chạy quan sát, không phải INP.</p><table><tr><th>Thao tác</th><th>Thiết bị</th><th>Lượt</th><th>Sẵn sàng (ms)</th><th>Accessibility</th><th>TBT (ms)</th><th>CLS</th></tr>${flows.map(flow => `<tr><td>${h(flow.name)}</td><td>${flow.device}</td><td>${flow.validRuns}/3</td><td>${number(flow.actionReadyMs)}</td><td>${number(flow.accessibility)}</td><td>${number(flow.tbtMs)}</td><td>${number(flow.cls, 4)}</td></tr>`).join('')}</table><footer><a href="REPORT.md">Báo cáo chi tiết</a> · <a href="audit.json">Đối soát báo cáo gốc</a> · <a href="summary.json">Dữ liệu tổng hợp</a><p>Hai trang mẫu đo bằng phiên user; preflight anonymous gặp 401 đã được giữ riêng. Các lượt Desktop sai cấu hình ban đầu được lưu trong invalid-device và loại khỏi trung vị. Không thay đổi số liệu retest 296 ca hoặc SSE ngày 25/12.</p></footer></main></html>`;
const flowEvidence = '<h2>Báo cáo gốc của từng tương tác</h2>' + flows.map(flow => `<details><summary>${h(flow.name)} · ${flow.device}</summary>${[1,2,3].map(repetition => { const id = `${flow.id}-${flow.device}-${repetition}`; return `<p>Lần ${repetition}: <a href="interactions/${id}.timespan.html">Timespan HTML</a> · <a href="interactions/${id}.timespan.json">JSON</a> · <a href="interactions/${id}.snapshot.html">Snapshot HTML</a> · <a href="interactions/${id}.snapshot.json">JSON</a></p>`; }).join('')}</details>`).join('');
const warningBanner = `<p style="padding:12px 15px;background:#fff3d6;border-left:4px solid #ca8a04;font-size:13px"><b>${summary.navigationWithoutWarnings} báo cáo không cảnh báo tải · ${summary.navigationWithWarnings} báo cáo có cảnh báo hết thời gian chờ.</b><br>* Trang chuyến đi giữ kết nối SSE Fetch đang mở. Điểm/LCP ở hàng có dấu * chỉ dùng chẩn đoán; chưa dùng kết luận tải hoàn chỉnh. <a href="streaming-load-warning-audit.json">Đối soát request còn mở</a>.</p>`;
writeFileSync(join(output, 'SUMMARY.html'), html.replace('navigation hợp lệ', 'báo cáo navigation đã ghi nhận').replace('<table>', warningBanner + '<table>').replace('</main>', flowEvidence + '</main>'));
console.log(JSON.stringify({ completeNavigation, navigation: verified.length, completeInteractions, interactions: flowVerified.length, errors: errors.length, report: join(output, 'REPORT.md'), summary: join(output, 'SUMMARY.html') }));
if (process.argv.includes('--capture-summary')) {
  const { puppeteer } = await dependencies(); const profile = join(output, 'private', 'summary-profile'); mkdirSync(profile, { recursive: true });
  const browser = await openBrowser(puppeteer, profile);
  try {
    const page = (await browser.pages())[0]; await page.setViewport({ width: 1536, height: 1100, deviceScaleFactor: 1 });
    await page.goto(new URL('file:///' + resolve(output, 'SUMMARY.html').replaceAll('\\', '/')).href);
    const overviewElement = await page.$('#overview');
    await overviewElement.screenshot({ path: join(output, '06-lighthouse-summary.png') });
    await page.goto(new URL('file:///' + resolve(output, 'lighthouse/trip-planner-mobile-2.html').replaceAll('\\', '/')).href);
    await page.waitForSelector('.lh-root', { timeout: 15_000 });
    await page.screenshot({ path: join(output, '07-lighthouse-trip-mobile-single-run.png') });
  } finally { await browser.close(); }
}
if (!completeNavigation || !completeInteractions) process.exitCode = 1;
