import { join } from 'node:path';
import { mkdirSync } from 'node:fs';
import { api, dependencies, injectAuth, json, local, openBrowser, origin, output, save } from './common.mjs';
import { targets } from './targets.mjs';

const fixturePath = join(output, 'fixtures.json'); const f = json(fixturePath);
const environment = json(join(output, 'environment.json'));
environment.data.activities = f.activityCount;
if (local.E2E_REFERENCE_TRIP_ID) {
  const source = await api('organizer', 'GET', `/trips/${local.E2E_REFERENCE_TRIP_ID}`);
  if (f.trip.destination !== source.destination) {
    const current = await api('organizer', 'GET', `/trips/${f.trip.id}`);
    f.trip = await api('organizer', 'PATCH', `/trips/${f.trip.id}`, { destination: source.destination, expectedCollaborationVersion: current.collaborationVersion });
    save(fixturePath, f);
  }
}
save(join(output, 'environment.json'), environment);
const { puppeteer } = await dependencies();
const profile = join(output, 'private', 'preflight-profile'); mkdirSync(profile, { recursive: true });
const browser = await openBrowser(puppeteer, profile);
const checks = [];
const only = process.argv.find(arg => arg.startsWith('--only='))?.split('=')[1]?.split(',');
try {
  for (const target of targets()) {
    if (only && !only.includes(target.id)) continue;
    const context = await browser.createBrowserContext(); const page = await context.newPage();
    await page.setViewport({ width: 1440, height: 900 }); await injectAuth(page, target.role);
    const apiResponses = []; page.on('response', response => { if (response.url().includes('/api/')) apiResponses.push({ path: new URL(response.url()).pathname, status: response.status() }); });
    const check = { id: target.id, url: origin + target.path, valid: false };
    try {
      await page.goto(check.url, { waitUntil: 'domcontentloaded', timeout: 45_000 });
      await page.waitForSelector(target.selector, { timeout: 20_000 });
      if (target.text) await page.waitForFunction(value => document.body.innerText.includes(value), { timeout: 20_000 }, target.text);
      if (target.critical) {
        for (let n = 0; n < 40 && !apiResponses.some(r => r.path.includes(target.critical) && r.status === 200); n++) await new Promise(resolve => setTimeout(resolve, 500));
      }
      check.finalUrl = page.url(); check.apiResponses = apiResponses;
      check.heading = await page.$$eval('h1,h2', elements => elements.map(el => el.textContent));
      check.bodyLength = await page.evaluate(() => document.body.innerText.length);
      check.valid = new URL(page.url()).pathname === target.path && (!target.critical || apiResponses.some(r => r.path.includes(target.critical) && r.status === 200));
      await page.screenshot({ path: join(output, `${target.id}-preflight.png`) });
    } catch (error) { check.error = error.message; }
    checks.push(check); console.log(`${check.valid ? 'READY' : 'NOT_READY'} ${target.id}${check.error ? ': ' + check.error.split('\n')[0] : ''}`);
    save(join(output, only ? 'preflight-followup.json' : 'preflight.json'), checks); await context.close();
  }
} finally { await browser.close(); }
if (checks.some(c => !c.valid)) process.exitCode = 1;
