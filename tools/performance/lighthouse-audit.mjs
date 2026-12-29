import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { dependencies, hash, injectAuth, json, openBrowser, origin, output, save } from './common.mjs';
import { targets, exclusions } from './targets.mjs';

if (process.argv.includes('--interactions')) { await import('./interaction-audit.mjs'); process.exit(process.exitCode || 0); }
if (process.argv.includes('--repair-config')) { await import('./repair-config.mjs'); process.exit(0); }
if (process.argv.includes('--summarize')) { await import('./summarize.mjs'); process.exit(process.exitCode || 0); }
if (process.argv.includes('--cleanup')) { await import('./cleanup.mjs'); process.exit(process.exitCode || 0); }

const { lighthouse, puppeteer, version } = await dependencies();
const reports = join(output, 'lighthouse'); mkdirSync(reports, { recursive: true });
const wanted = process.argv.find(a => a.startsWith('--target='))?.split('=')[1];
const wantedDevice = process.argv.find(a => a.startsWith('--device='))?.split('=')[1];
const maxRuns = Number(process.argv.find(a => a.startsWith('--runs='))?.split('=')[1] || 3);
const ledger = join(output, 'navigation-ledger.jsonl');
const manifest = targets(); save(join(output, 'coverage.json'), { targets: manifest, exclusions, repetitions: 3, devices: ['mobile', 'desktop'], plannedNavigationAudits: manifest.length * 6 });

for (let repetition = 1; repetition <= maxRuns; repetition++) {
  for (const target of manifest) {
    if (wanted && target.id !== wanted) continue;
    for (const device of ['mobile', 'desktop']) {
      if (wantedDevice && wantedDevice !== device) continue;
      const id = `${target.id}-${device}-${repetition}`;
      const receiptPath = join(reports, id + '.receipt.json');
      if (existsSync(receiptPath) && json(receiptPath).valid) { console.log(`REUSE ${id}`); continue; }
      const profile = join(output, 'private', 'profiles', id + '-' + Date.now());
      mkdirSync(profile, { recursive: true });
      let browser; let record = { id, target: target.id, pageName: target.name, device, repetition, startedAt: new Date().toISOString(), role: target.role || 'anonymous', requestedUrl: origin + target.path, lighthouseVersion: version, valid: false };
      const started = performance.now();
      try {
        browser = await openBrowser(puppeteer, profile);
        record.browserVersion = await browser.version();
        const page = (await browser.pages())[0];
        await injectAuth(page, target.role);
        const cdp = await page.createCDPSession(); await cdp.send('Network.clearBrowserCache'); await cdp.detach();
        const apiResponses = []; const pageErrors = []; const requestsFailed = [];
        page.on('response', response => { if (response.url().startsWith(origin + '/api/')) apiResponses.push({ path: new URL(response.url()).pathname, status: response.status() }); });
        page.on('pageerror', error => pageErrors.push(error.message));
        page.on('requestfailed', request => requestsFailed.push({ url: request.url().split('?')[0], error: request.failure()?.errorText }));
        const flags = { output: ['html', 'json'], logLevel: 'error', onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'], disableStorageReset: true, maxWaitForLoad: 45_000 };
        console.log(`START ${id}`);
        const result = await lighthouse.default(origin + target.path, flags, device === 'desktop' ? lighthouse.desktopConfig : undefined, page);
        if (!result) throw new Error('Lighthouse returned no report');
        const lhr = result.lhr;
        const resultReports = Array.isArray(result.report) ? result.report : [lighthouse.generateReport(lhr, 'html'), JSON.stringify(lhr)];
        writeFileSync(join(reports, id + '.html'), resultReports[0]); writeFileSync(join(reports, id + '.json'), resultReports[1]);
        record.reportFiles = { html: `lighthouse/${id}.html`, json: `lighthouse/${id}.json` };
        record.sha256 = { html: hash(join(reports, id + '.html')), json: hash(join(reports, id + '.json')) };
        record.fetchTime = lhr.fetchTime; record.finalUrl = lhr.finalDisplayedUrl || lhr.finalUrl;
        record.runtimeError = lhr.runtimeError || null; record.runWarnings = lhr.runWarnings || [];
        record.settings = lhr.configSettings;
        record.scores = Object.fromEntries(Object.entries(lhr.categories).map(([key, value]) => [key, value.score === null ? null : Math.round(value.score * 100)]));
        record.metrics = Object.fromEntries(['first-contentful-paint', 'largest-contentful-paint', 'speed-index', 'total-blocking-time', 'cumulative-layout-shift', 'interactive', 'server-response-time'].map(key => [key, lhr.audits[key]?.numericValue ?? null]));
        await page.waitForSelector(target.selector, { timeout: 15_000 });
        if (target.text) await page.waitForFunction(value => document.body.innerText.includes(value), { timeout: 15_000 }, target.text);
        const body = await page.evaluate(() => ({ textLength: document.body.innerText.length, headings: [...document.querySelectorAll('h1,h2')].map(node => node.textContent), hasPasswordForm: !!document.querySelector('input[type=password]'), tripDays: document.querySelectorAll('[data-day-id]').length, mapTiles: document.querySelectorAll('.leaflet-tile-loaded').length, authPresent: Boolean(localStorage.getItem('vigo_access_token')), domUrl: location.href }));
        record.contentCheck = body; record.apiResponses = apiResponses; record.pageErrors = pageErrors; record.failedRequests = requestsFailed;
        const pathOK = new URL(page.url()).pathname === new URL(record.requestedUrl).pathname && new URL(record.finalUrl).pathname === new URL(record.requestedUrl).pathname;
        const apiOK = !target.critical || apiResponses.some(response => response.path.includes(target.critical) && response.status === 200);
        const deviceOK = lhr.configSettings.formFactor === device && lhr.configSettings.screenEmulation.mobile === (device === 'mobile');
        record.valid = !lhr.runtimeError && pathOK && apiOK && deviceOK && body.textLength > 100 && (!target.role || body.authPresent) && record.scores.performance !== null;
        record.validation = { correctPath: pathOK, correctDevice: deviceOK, criticalApi200: apiOK, realTargetContent: body.textLength > 100, authenticatedWhenRequired: !target.role || body.authPresent, notLoginRedirect: pathOK };
        if (!record.valid) record.error = 'Report retained but excluded from medians: content/path/API/runtime validation failed.';
        await page.screenshot({ path: join(reports, id + '.page.png'), fullPage: false });
        record.screenshot = `lighthouse/${id}.page.png`;
        console.log(`${record.valid ? 'OK' : 'INVALID'} ${id} P=${record.scores.performance} A=${record.scores.accessibility} BP=${record.scores['best-practices']} SEO=${record.scores.seo} LCP=${Math.round(record.metrics['largest-contentful-paint'] || 0)}ms`);
      } catch (error) { record.error = error.message; console.log(`ERROR ${id}: ${error.message.split('\n')[0]}`); }
      finally {
        record.durationMs = Math.round(performance.now() - started); record.completedAt = new Date().toISOString();
        save(receiptPath, record); appendFileSync(ledger, JSON.stringify(record) + '\n');
        if (browser) await browser.close().catch(() => {});
        const relative = profile.slice(output.length + 1);
        if (!relative.startsWith('private') || !profile.startsWith(output + '\\') && !profile.startsWith(output + '/')) throw new Error('Profile cleanup target escaped audit workspace.');
        try { rmSync(profile, { recursive: true, force: true, maxRetries: 3 }); } catch { /* temporary profile may still be held by Chrome */ }
      }
    }
  }
}
console.log('Navigation batch complete. Run summarize.mjs to verify all reports and build the readable summary.');
