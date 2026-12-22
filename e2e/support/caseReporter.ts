import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { FullResult, Reporter, TestCase, TestResult } from '@playwright/test/reporter';

interface CatalogCase {
  id: string; module: string; title: string; priority: string;
  previousStatus: string; requiresClarification: boolean;
}
interface Check {
  title: string; project: string; status: string; durationMs: number;
  skipReason?: string;
  cases: Array<{ id: string; coverage: string }>;
}

export default class CaseReporter implements Reporter {
  private checks: Check[] = [];

  onTestEnd(test: TestCase, result: TestResult) {
    const bindings = test.annotations.filter((annotation) => annotation.type === 'case').map((annotation) => {
      const [id, coverage = 'partial'] = (annotation.description || '').split('|');
      return { id, coverage };
    });
    // A fixture can skip before a test body adds its runtime annotation.
    if (!bindings.length) {
      for (const id of test.title.match(/VIGO-[A-Z0-9]+-\d+/g) || []) bindings.push({ id, coverage: 'partial' });
    }
    this.checks.push({
      title: test.title,
      project: test.parent.project()?.name || '',
      status: result.status,
      durationMs: result.duration,
      skipReason: test.annotations.find((annotation) => annotation.type === 'skip')?.description,
      cases: bindings,
    });
  }

  onEnd(result: FullResult) {
    const catalogFile = resolve('e2e/cases/catalog.json');
    const catalog = existsSync(catalogFile) ? JSON.parse(readFileSync(catalogFile, 'utf8')) : { cases: [] };
    const cases = (catalog.cases as CatalogCase[]).map((source) => {
      const checks = this.checks.filter((check) => check.cases.some((binding) => binding.id === source.id));
      const full = checks.filter((check) => check.cases.some((binding) => binding.id === source.id && binding.coverage === 'full'));
      let status = 'Not Run';
      let reason = checks.length ? 'Only partial criteria were automated.' : 'No automated check executed in this run.';
      if (source.requiresClarification) {
        status = 'Blocked'; reason = 'Expected behavior is not yet confirmed in the workbook.';
      } else if (checks.length && checks.every((check) => check.status === 'skipped')) {
        status = 'Blocked'; reason = checks.find((check) => check.skipReason)?.skipReason || 'Required checks were skipped.';
      } else if (full.length) {
        if (full.some((check) => ['failed', 'timedOut', 'interrupted'].includes(check.status))) status = 'Fail';
        else if (full.every((check) => check.status === 'passed')) status = 'Pass';
        else status = 'Blocked';
        reason = status === 'Blocked' ? 'Required checks were skipped.' : 'See the linked checks and HTML report.';
      }
      return { ...source, status, coverage: full.length ? 'full' : checks.length ? 'partial' : 'none', reason, checks: checks.map((check) => `${check.project}: ${check.title} (${check.status})`) };
    });
    const directory = resolve('playwright-report');
    mkdirSync(directory, { recursive: true });
    writeFileSync(resolve(directory, 'excel-cases.json'), JSON.stringify({
      sourceWorkbook: catalog.sourceWorkbook, sourceSha256: catalog.sourceSha256,
      generatedAt: new Date().toISOString(), runStatus: result.status, checks: this.checks, cases,
    }, null, 2));
    const csv = (value: unknown) => `"${String(value ?? '').replaceAll('"', '""')}"`;
    const columns = ['id', 'module', 'title', 'previousStatus', 'status', 'coverage', 'reason', 'checks'] as const;
    const lines = [columns.join(','), ...cases.map((item) => columns.map((column) => csv(Array.isArray(item[column]) ? item[column].join('; ') : item[column])).join(','))];
    writeFileSync(resolve(directory, 'excel-cases.csv'), '\uFEFF' + lines.join('\r\n'));
  }
}
