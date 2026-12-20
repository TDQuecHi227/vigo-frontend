import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import type { Reporter, TestCase, TestResult } from '@playwright/test/reporter';

interface RowResult { id: string; sheet: string; status: string; actual: string; evidence: string; date: string; tester: string; defect: string }
const file = resolve('.qa.local/workbook-run/results.json');
export default class WorkbookReporter implements Reporter {
  onTestEnd(test: TestCase, result: TestResult) {
    const id = test.annotations.find((annotation) => annotation.type === 'workbook-case')?.description;
    if (!id) return;
    const sheet = id.split('-')[1];
    const skipped = test.annotations.find((annotation) => annotation.type === 'skip')?.description;
    const observed = test.annotations.filter((annotation) => annotation.type === 'observation').map((annotation) => annotation.description).join('\n');
    let actual = result.status === 'skipped' ? skipped || 'Thiếu điều kiện kiểm thử.' : observed;
    if (result.status !== 'passed' && result.status !== 'skipped') actual += '\n' + stripVTControlCharacters(result.errors.map((error) => error.message || '').join('\n'));
    for (const [name, secret] of Object.entries(process.env)) if (name.startsWith('E2E_') && name.includes('PASSWORD') && secret) actual = actual.replaceAll(secret, '[REDACTED]');
    actual = actual.replace(/Bearer\s+[A-Za-z0-9._~-]+/g, 'Bearer [REDACTED]').replace(/[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}/g, '[JWT REDACTED]');
    mkdirSync(resolve('.qa.local/workbook-run'), { recursive: true });
    const results: Record<string, RowResult> = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
    const status = result.status === 'passed' ? 'Pass' : result.status === 'skipped' ? 'Blocked' : 'Fail';
    const screenshot = `.qa.local/workbook-run/evidence/${id}.png`;
    results[id] = { id, sheet, status, actual: actual || 'Đã thực hiện các bước và kiểm tra tiêu chí trong handler của case.', evidence: `Playwright Chrome / ${test.location.file.split(/[\\/]/).slice(-2).join('/')} / ${test.title}${existsSync(screenshot) ? ` / ${screenshot}` : ''}`, date: '2026-12-13', tester: 'Codex / Playwright Chrome', defect: status === 'Fail' ? `E2E-${id}` : '' };
    writeFileSync(file, JSON.stringify(results, null, 2));
    console.log(`[EXCEL] ${id}: ${status}`);
  }
}
