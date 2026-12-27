import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import type { Reporter, TestCase, TestResult } from '@playwright/test/reporter';

interface RowResult { id: string; sheet: string; status: string; actual: string; evidence: string; date: string; tester: string; defect: string; startedAt: string; durationMs: number; level: string }
export default class WorkbookReporter implements Reporter {
  private readonly results: Record<string, RowResult> = {};
  private readonly directory = process.env.E2E_WORKBOOK_RUN_DIR || resolve('.qa.local/workbook-run/runs', new Date().toISOString().replace(/[:.]/g, '-'));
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
    actual = actual.replace(/([#?&]token=)[^\s&"'<>]+/gi, '$1[REDACTED]');
    mkdirSync(this.directory, { recursive: true });
    const cleanupFailed = test.annotations.some(annotation => annotation.type === 'cleanup-failed');
    const handlerFailed = test.annotations.some(annotation => annotation.type === 'handler-failed');
    const status = result.status === 'skipped' || (cleanupFailed && !handlerFailed) ? 'Blocked' : result.status === 'passed' ? 'Pass' : 'Fail';
    if (cleanupFailed) actual += '\nLỗi dọn fixture: xem cleanup-failed; không dùng lỗi hạ tầng đơn lẻ để kết luận lỗi sản phẩm.';
    const attachments = result.attachments.filter(attachment => attachment.path).map(attachment => attachment.path);
    this.results[id] = {
      id, sheet, status, actual: actual || 'Các assertion trong handler đã đạt. Phạm vi kiểm chứng phải đối chiếu handler, không tự suy rộng thành mọi bước UI.',
      evidence: `${test.location.file}:${test.location.line}; ${attachments.join('; ')}; ${resolve(this.directory, 'report/index.html')}`,
      date: new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit' }).format(result.startTime),
      startedAt: result.startTime.toISOString(), durationMs: result.duration, tester: 'Playwright / Chrome',
      defect: status === 'Fail' ? id === 'VIGO-AUTH-022' ? 'E2E-AUTH-001' : `E2E-${id}` : '',
      level: test.annotations.find(annotation => annotation.type === 'test-level')?.description || 'Theo handler: UI/API/Unit/mô phỏng; không suy rộng từ tên project',
    };
    writeFileSync(resolve(this.directory, 'results.json'), JSON.stringify(this.results, null, 2));
    console.log(`[EXCEL] ${id}: ${status}`);
  }
}
