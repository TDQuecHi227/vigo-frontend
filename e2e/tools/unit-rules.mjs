import { execFile } from 'node:child_process';
import { existsSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { delimiter, resolve } from 'node:path';
import { promisify } from 'node:util';
function jars(directory) { if (!existsSync(directory)) return []; return readdirSync(directory, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? jars(resolve(directory, entry.name)) : entry.name.endsWith('.jar') && !/-sources|-javadoc/.test(entry.name) ? [resolve(directory, entry.name)] : []); }
const cp = [resolve('../../vigo-backend/target/classes'), ...['org/springframework', 'org/mongodb', 'jakarta', 'org/slf4j'].flatMap(p => jars(`C:/Users/Admin/.m2/repository/${p}`))].join(delimiter);
mkdirSync('.qa.local/workbook-run', { recursive: true });
const file = resolve('.qa.local/workbook-run/unit-rules.args');
writeFileSync(file, ['--class-path', `"${cp.replaceAll('\\', '/')}"`, `"${resolve('e2e/tools/RulesWorkbookChecks.java').replaceAll('\\', '/')}"`, process.argv[2] === 'roles' ? 'roles' : 'food'].join('\n'));
try {
  const result = await promisify(execFile)(process.env.E2E_JAVA_EXE || 'C:/Program Files/Java/jdk-21/bin/java.exe', [`@${file}`], { timeout: 35_000, windowsHide: true });
  process.stdout.write(result.stdout);
} catch (error) { process.stdout.write(JSON.stringify({ ok: false, reason: String(error.stderr || 'Unit runner unavailable').slice(0, 1500) }) + '\n'); process.exitCode = 1; }
