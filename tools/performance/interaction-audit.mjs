import { appendFileSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { dependencies, delay, hash, injectAuth, json, openBrowser, origin, output, save } from './common.mjs';

const { lighthouse, puppeteer, version } = await dependencies();
const f = json(join(output, 'fixtures.json')); const folder = join(output, 'interactions'); mkdirSync(folder, { recursive: true });
const scenarios = [
  { id: 'discussion', name: 'Mở thảo luận và bình chọn', text: 'Thảo luận', prefix: true, labelPrefix: 'Mở thảo luận', heading: 'Thảo luận', expected: 'h2', dialog: false },
  { id: 'expense-analysis', name: 'Mở phân tích chi tiêu', text: 'Xem phân tích chi tiêu', expected: 'dialog[open], [role=dialog]', dialog: true },
  { id: 'settlements', name: 'Mở số dư nhóm / thanh toán', text: 'Số dư nhóm', expected: 'dialog[open], [role=dialog]', dialog: true },
  { id: 'album', name: 'Mở album có ba ảnh thật', label: `Xem album ảnh của ${f.items[0].title}`, expected: '[id^=album-photo-] img', dialog: true },
  { id: 'activity-log', name: 'Mở nhật ký chuyến đi', label: 'Xem nhật ký chuyến đi', expected: 'dialog[open], [role=dialog]', dialog: true },
  { id: 'map', name: 'Mở bản đồ và các marker / tuyến', text: 'Bản đồ', expected: '.leaflet-tile-loaded', dialog: false },
];
save(join(output, 'interaction-plan.json'), { scenarios, devices: ['mobile', 'desktop'], repetitions: 3, plannedAudits: scenarios.length * 6, mode: 'Lighthouse timespan for observed interaction + snapshot for accessibility/best-practices; no navigation Performance/LCP score inferred.' });

async function button(page, scenario) {
  await page.waitForFunction(({ label, labelPrefix, text, prefix }) => [...document.querySelectorAll('button')].some(b => b.getBoundingClientRect().width > 0 && (label ? b.getAttribute('aria-label') === label : (labelPrefix && b.getAttribute('aria-label')?.startsWith(labelPrefix)) || (text && (prefix ? b.textContent.trim().startsWith(text) : b.textContent.trim() === text)))), { timeout: 20_000 }, scenario);
  const handle = await page.evaluateHandle(({ label, labelPrefix, text, prefix }) => [...document.querySelectorAll('button')].find(b => b.getBoundingClientRect().width > 0 && (label ? b.getAttribute('aria-label') === label : (labelPrefix && b.getAttribute('aria-label')?.startsWith(labelPrefix)) || (text && (prefix ? b.textContent.trim().startsWith(text) : b.textContent.trim() === text)))), scenario);
  const element = handle.asElement(); await element.scrollIntoView(); await delay(250); return element;
}
for (let repetition = 1; repetition <= 3; repetition++) for (const device of ['mobile', 'desktop']) for (const scenario of scenarios) {
  const id = `${scenario.id}-${device}-${repetition}`; const receipt = join(folder, id + '.receipt.json');
  if (existsSync(receipt) && json(receipt).valid) { console.log(`REUSE flow ${id}`); continue; }
  const profile = join(output, 'private', 'flow-profiles', id + '-' + Date.now()); mkdirSync(profile, { recursive: true });
  let browser; let page; const record = { id, target: scenario.id, pageName: scenario.name, repetition, device, lighthouseVersion: version, startedAt: new Date().toISOString(), mode: 'timespan+snapshot', valid: false };
  try {
    browser = await openBrowser(puppeteer, profile); page = (await browser.pages())[0];
    const apiResponses = [];
    page.on('response', response => { if (response.url().includes('/api/')) apiResponses.push({ path: new URL(response.url()).pathname, status: response.status() }); });
    await page.setViewport(device === 'mobile' ? { width: 412, height: 823, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true } : { width: 1350, height: 940, deviceScaleFactor: 1 });
    await injectAuth(page, 'organizer'); await page.goto(`${origin}/trips/${f.trip.id}`, { waitUntil: 'domcontentloaded', timeout: 45_000 });
    await page.waitForSelector('[data-day-id]', { timeout: 30_000 });
    const readyApi = scenario.id === 'discussion' ? `/items/${f.pollItem.id}/votes` : ['expense-analysis', 'settlements'].includes(scenario.id) ? '/balances' : '/itinerary';
    for (let i = 0; i < 60 && !apiResponses.some(r => r.path.includes(readyApi) && r.status === 200); i++) await delay(250);
    if (!apiResponses.some(r => r.path.includes(readyApi) && r.status === 200)) throw new Error('Baseline data API not ready: ' + readyApi);
    if (device === 'mobile' && scenario.id === 'discussion') {
      // Mobile footer is the real navigation to the discussion pane.
      scenario.mobile = true;
    }
    if (scenario.id === 'map') {
      if (device === 'desktop') {
        const discussion = await button(page, { text: 'Thảo luận', prefix: true, labelPrefix: 'Mở thảo luận' }); await discussion.click();
        await page.waitForFunction(() => [...document.querySelectorAll('h2')].some(n => n.textContent.trim() === 'Thảo luận'), { timeout: 20_000 });
        scenario.label = 'Quay lại bản đồ';
      } else { delete scenario.label; }
    }
    const action = await button(page, scenario); await delay(800);
    console.log(`START flow ${id}`);
    const options = { flags: { logLevel: 'error', disableStorageReset: true }, ...(device === 'desktop' ? { config: lighthouse.desktopConfig } : {}) };
    const timer = await lighthouse.startTimespan(page, options);
    const actionStart = Date.now(); await action.click();
    if (scenario.id !== 'discussion') await page.waitForSelector(scenario.expected, { visible: true, timeout: 25_000 });
    if (scenario.dialog) await page.waitForSelector('dialog[open], [role=dialog]', { visible: true, timeout: 15_000 });
    if (scenario.id === 'discussion') await page.waitForFunction(() => [...document.querySelectorAll('h2')].some(n => n.textContent.trim() === 'Thảo luận' && n.getBoundingClientRect().width > 0), { timeout: 20_000 });
    if (scenario.id === 'discussion') await page.waitForFunction(() => document.body.innerText.includes('Đang bình chọn'), { timeout: 20_000 });
    if (scenario.id === 'activity-log') await page.waitForFunction(() => document.querySelector('dialog[open], [role=dialog]')?.innerText.includes('thay đổi được ghi lại'), { timeout: 25_000 });
    if (scenario.id === 'expense-analysis') await page.waitForFunction(() => document.querySelector('dialog[open], [role=dialog]')?.innerText.includes('Tổng đã chi:'), { timeout: 15_000 });
    if (scenario.id === 'album') await page.waitForFunction(() => { const imgs = [...document.querySelectorAll('[id^=album-photo-] img')]; return imgs.length === 3 && imgs.every(img => img.complete && img.naturalWidth > 0); }, { timeout: 45_000 });
    if (scenario.id === 'map') await page.waitForFunction(() => [...document.querySelectorAll('.leaflet-tile-loaded')].some(img => img.complete && img.naturalWidth > 0), { timeout: 45_000 });
    record.actionReadyMs = Date.now() - actionStart;
    await delay(1200); const measured = await timer.endTimespan();
    record.metrics = Object.fromEntries(['total-blocking-time', 'cumulative-layout-shift', 'interaction-to-next-paint'].map(key => [key, measured.lhr.audits[key]?.numericValue ?? null]));
    record.runtimeError = measured.lhr.runtimeError || null;
    writeFileSync(join(folder, id + '.timespan.json'), JSON.stringify(measured.lhr, null, 2)); writeFileSync(join(folder, id + '.timespan.html'), lighthouse.generateReport(measured.lhr));
    const snapshot = await lighthouse.snapshot(page, { ...options, flags: { ...options.flags, onlyCategories: ['accessibility', 'best-practices'] } });
    record.snapshotScores = Object.fromEntries(Object.entries(snapshot.lhr.categories).map(([key, v]) => [key, v.score === null ? null : Math.round(v.score * 100)]));
    writeFileSync(join(folder, id + '.snapshot.json'), JSON.stringify(snapshot.lhr, null, 2)); writeFileSync(join(folder, id + '.snapshot.html'), lighthouse.generateReport(snapshot.lhr));
    record.contentCheck = await page.evaluate(() => ({ url: location.href, dialogs: [...document.querySelectorAll('dialog[open], [role=dialog]')].map(n => n.innerText.slice(0, 140)), photos: document.querySelectorAll('[id^=album-photo-] img').length, headings: [...document.querySelectorAll('h1,h2')].map(n => n.textContent) }));
    record.apiResponses = apiResponses;
    await page.screenshot({ path: join(folder, id + '.page.png') });
    record.valid = !measured.lhr.runtimeError && !snapshot.lhr.runtimeError && new URL(page.url()).pathname === `/trips/${f.trip.id}`;
    record.sha256 = Object.fromEntries(['timespan.json', 'timespan.html', 'snapshot.json', 'snapshot.html'].map(suffix => [suffix, hash(join(folder, id + '.' + suffix))]));
    console.log(`${record.valid ? 'OK' : 'INVALID'} flow ${id}: ready=${record.actionReadyMs}ms A=${record.snapshotScores.accessibility}`);
  } catch (error) {
    record.error = error.message;
    if (page && !page.isClosed()) {
      try { await page.screenshot({ path: join(folder, id + '.error.png') }); record.diagnostic = await page.evaluate(() => ({ url: location.href, openDialogs: document.querySelectorAll('dialog[open], [role=dialog]').length, headings: [...document.querySelectorAll('h1,h2')].filter(n => n.getBoundingClientRect().width > 0).map(n => n.textContent) })); } catch { /* target may have closed */ }
    }
    console.log(`ERROR flow ${id}: ${error.message.split('\n')[0]}`);
  }
  finally {
    record.completedAt = new Date().toISOString(); save(receipt, record); appendFileSync(join(output, 'interaction-ledger.jsonl'), JSON.stringify(record) + '\n');
    if (browser) await browser.close().catch(() => {});
    if (profile.startsWith(output + '\\') || profile.startsWith(output + '/')) { try { rmSync(profile, { recursive: true, force: true, maxRetries: 3 }); } catch { /* retained private profile */ } }
  }
}
