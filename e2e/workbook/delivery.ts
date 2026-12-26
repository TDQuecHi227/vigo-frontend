import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { parseEnv } from 'node:util';
import { expect } from '@playwright/test';
import { authStatePath } from '../support/env';
import { apiURL } from '../support/session';
import { type Handler, freshSession } from './context';
export const deliveryBlocks: Record<string, string> = {
  'VIGO-DEP-001': 'Chưa có release candidate/tag và bộ cấu hình container thử nghiệm riêng để build/start Docker rồi kiểm tra API; hiện đang test backend chạy local.',
  'VIGO-DEP-002': 'Chưa có backend triển khai vào Atlas thử nghiệm riêng và lệnh khởi động lại instance đó; đọc/ghi local không đủ bao phủ bước deploy/restart.',
  'VIGO-DEP-003': 'Chưa có URL Render HTTPS của môi trường thử nghiệm và cấu hình HTTP/chứng chỉ đối chứng.',
  'VIGO-DEP-004': 'Chưa có URL Vercel thử nghiệm nằm trong allowed origins; localhost không thay thế được tiền điều kiện Vercel.',
  'VIGO-DEP-006': 'Cần instance riêng để bỏ/sửa MONGODB_URI và GOONG_API_KEY rồi khởi động lại; không sửa bí mật hay làm gián đoạn server dùng chung.',
  'VIGO-DEP-008': 'Chưa có cặp URL Vercel/Render HTTPS thử nghiệm. Các luồng localhost không chứng minh không mixed-content trên bản triển khai.',
  'VIGO-DEP-009': 'Chưa có frontend Vercel và backend Render thử nghiệm để kiểm tra SSE xuyên proxy/hạ tầng thật.',
  'VIGO-DEP-010': 'Chưa có URL bản triển khai thử nghiệm để kiểm tra upload/download Cloudinary trên hạ tầng đó.',
  'VIGO-DEP-012': 'Chưa có bộ API specification đầy đủ được chốt cho release candidate. Tài liệu hiện có là hướng dẫn từng module và tích hợp Sprint 2; chưa đủ làm oracle cho mọi endpoint/DTO/quyền.',
  'VIGO-DEP-013': 'Chưa tìm thấy sơ đồ MongoDB/ERD đã chốt của release candidate trong hai repository; model Java không phải sơ đồ đối chứng độc lập.',
  'VIGO-DEP-015': 'Cần người nhận bàn giao và môi trường sạch để thiết lập chỉ theo README; việc tác giả test tự dùng môi trường đã cấu hình không thay thế bước này.',
  'VIGO-DEP-016': 'Cần release candidate, người nghiệm thu và biên bản/quyết định phát hành. Không tự ghi Pass thay cho người có thẩm quyền.',
};
export const delivery: Record<string, Handler> = {
  'VIGO-DEP-005': async c => {
    const page = await c.anonymousPage(); const origin = 'http://vigo-untrusted.example.test'; await page.route(`${origin}/**`, route => route.fulfill({ contentType: 'text/html', body: '<html><title>ViGo CORS test origin</title></html>' })); await page.goto(`${origin}/`); const session = await freshSession(c.request, 'organizer');
    const outcome = await page.evaluate(async ({ target, token }) => { try { const response = await fetch(target, { headers: { Authorization: `Bearer ${token}` } }); return { readable: true, status: response.status }; } catch { return { readable: false }; } }, { target: apiURL('/trips'), token: session.accessToken }); expect(outcome.readable).toBe(false); const preflight = await c.request.fetch(apiURL('/trips'), { method: 'OPTIONS', headers: { Origin: origin, 'Access-Control-Request-Method': 'GET', 'Access-Control-Request-Headers': 'authorization' } }); expect(preflight.headers()['access-control-allow-origin']).not.toBe(origin); expect((await c.request.get(apiURL('/trips'))).status()).toBe(401); c.note(`Chrome từ origin không được phép không đọc được phản hồi; preflight HTTP ${preflight.status()}; API không token vẫn 401.`);
  },
  'VIGO-DEP-007': async c => {
    if (!existsSync('.qa.local/workbook-run/build.json')) c.block('Cần chạy npm run build và khởi động Vite preview trên 127.0.0.1:4173 trước khi kiểm tra bản build.');
    const build = JSON.parse(readFileSync('.qa.local/workbook-run/build.json', 'utf8')); expect(build.success).toBe(true); const t = await c.newTrip(); const url = 'http://127.0.0.1:4173'; const context = await c.browser.newContext({ baseURL: url }); c.contexts.push(context); const session = await freshSession(c.request, 'organizer'); await context.addInitScript(session => { localStorage.setItem('vigo_access_token', session.accessToken); localStorage.setItem('vigo_refresh_token', session.refreshToken); localStorage.setItem('vigo_user_info', JSON.stringify(session.user)); }, session); const page = await context.newPage(); const response = await page.goto(`/trips/${t.id}`); expect(response?.status()).toBe(200); await expect(page.getByRole('banner').getByText(t.name, { exact: true })).toBeVisible(); const reload = await page.reload(); expect(reload?.status()).toBe(200); await expect(page.getByRole('banner').getByText(t.name, { exact: true })).toBeVisible(); c.note('npm run build thành công; phục vụ dist bằng Vite preview trên 127.0.0.1:4173, truy cập trực tiếp và F5 đường dẫn trip trả 200, tải đúng dữ liệu. Đây là triển khai local bản build, chưa phải Vercel.');
  },
  'VIGO-DEP-011': async c => {
    const directory = resolve('dist/assets'); expect(existsSync(directory)).toBe(true); const env = parseEnv(readFileSync(resolve('../../vigo-backend/.env'), 'utf8')); const privateNames = ['MONGODB_URI', 'JWT_SECRET', 'JWT_SECRET_KEY', 'JWT_SIGNING_KEY', 'GOONG_API_KEY', 'CLOUDINARY_API_SECRET', 'GOOGLE_CLIENT_SECRET', 'MAIL_PASSWORD', 'REFRESH_TOKEN_PEPPER']; const secrets = privateNames.map(name => env[name]).filter((secret): secret is string => Boolean(secret && secret.length >= 8)); const assets = readdirSync(directory).filter(name => /\.js$/.test(name)); expect(assets.length).toBeGreaterThan(0); const leaked: string[] = [];
    for (const asset of assets) { const code = readFileSync(resolve(directory, asset), 'utf8'); if (secrets.some(secret => code.includes(secret)) || /mongodb(?:\+srv)?:\/\/[^\s"'<>]+:[^\s"'<>]+@|-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/.test(code)) leaked.push(asset); }
    expect(leaked, 'Tên bundle phát hiện chứa giá trị bí mật; không ghi giá trị đó vào báo cáo').toEqual([]); const page = await c.page(); const errors: string[] = []; page.on('console', message => { const text = message.text(); if (secrets.some(secret => text.includes(secret))) errors.push('Secret in browser console'); }); await page.goto('/home'); await expect(page.getByRole('region', { name: 'Chuyến đi sắp tới', exact: true })).toBeVisible(); expect(errors).toEqual([]); expect(JSON.stringify(JSON.parse(readFileSync(authStatePath('organizer'), 'utf8'))).length).toBeGreaterThan(0); c.note(`Đã quét ${assets.length} JavaScript bundle của bản build bằng giá trị bí mật backend thực tế trong bộ nhớ; báo cáo chỉ ghi số lượng, không in khóa.`);
  },
  'VIGO-DEP-014': async c => { if (!existsSync('.qa.local/workbook-run/workbook-audit.json')) c.block('Chưa xuất snapshot Excel và chạy đối soát cuối; case kiểm tra báo cáo sẽ chạy sau khi ghi kết quả các sheet khác.'); const audit = JSON.parse(readFileSync('.qa.local/workbook-run/workbook-audit.json', 'utf8')); const hash = createHash('sha256').update(readFileSync('.qa.local/workbook-run/results.json')).digest('hex'); if (audit.ledgerSha256 !== hash) c.block('Ledger đã thay đổi sau lần đối soát Excel; cần xuất và audit lại trước khi kết luận báo cáo Pass.'); expect(audit.total).toBe(296); expect(audit.valid).toBe(true); c.note(`Kiểm tra workbook bằng openpyxl: ${audit.total} case, tổng trạng thái/ledger/criteria và Defect Log khớp; không dùng trạng thái lịch sử thay kết quả mới.`); },
};
