import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

if (existsSync('.env.e2e.local')) process.loadEnvFile('.env.e2e.local');
const argumentsFromCLI = process.argv.slice(2);
const sourceArgument = argumentsFromCLI.find(argument => argument.startsWith('--source-run='));
const sourceRun = sourceArgument ? resolve(sourceArgument.slice('--source-run='.length)) : undefined;
if (sourceRun && !existsSync(resolve(sourceRun, 'metadata.json'))) throw new Error('Source run metadata not found.');
const playwrightArguments = argumentsFromCLI.filter(argument => !argument.startsWith('--source-run='));
const runId = new Date().toISOString().replace(/[:.]/g, '-');
const directory = resolve('.qa.local/workbook-run/runs', runId);
mkdirSync(directory, { recursive: true });
const git = (cwd, ...args) => {
  try { return execFileSync('git', ['-c', `safe.directory=${cwd.replaceAll('\\', '/')}`, '-C', cwd, ...args], { encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
  catch { return 'unavailable'; }
};
const backend = resolve('../../vigo-backend');
const metadata = {
  runId, startedAt: new Date().toISOString(),
  frontend: { commit: git(process.cwd(), 'rev-parse', 'HEAD'), branch: git(process.cwd(), 'branch', '--show-current'), dirty: Boolean(git(process.cwd(), 'status', '--porcelain')) },
  backendSource: { commit: git(backend, 'rev-parse', 'HEAD'), branch: git(backend, 'branch', '--show-current'), dirty: Boolean(git(backend, 'status', '--porcelain')) },
  note: 'Backend source identity is recorded; the pre-existing running process was supplied by the user. Fixture writes are limited to owned E2E resources; the reference trip is checked before and after.',
  catalogSha256: createHash('sha256').update(readFileSync('e2e/cases/catalog.json')).digest('hex'),
  commands: argumentsFromCLI,
  ...(sourceRun ? { prerequisiteSourceRun: sourceRun } : {}),
};
writeFileSync(resolve(directory, 'metadata.json'), JSON.stringify(metadata, null, 2));
console.log(`Workbook run: ${runId}`);
const child = spawn(process.execPath, ['node_modules/@playwright/test/cli.js', 'test', '-c', 'playwright.workbook.config.ts', ...playwrightArguments], {
  stdio: 'inherit', windowsHide: true,
  env: { ...process.env, ...(sourceRun ? { E2E_RECHECK_SOURCE: sourceRun } : {}), E2E_WORKBOOK_RUN_DIR: directory, E2E_AUTH_DIR: resolve(directory, 'private-auth'), E2E_ALLOW_FIXTURE_WRITES: 'true', PLAYWRIGHT_HTML_OPEN: 'never' },
});
child.on('exit', (code, signal) => {
  writeFileSync(resolve(directory, 'metadata.json'), JSON.stringify({ ...metadata, finishedAt: new Date().toISOString(), exitCode: code, signal }, null, 2));
  process.exitCode = code ?? 1;
});
