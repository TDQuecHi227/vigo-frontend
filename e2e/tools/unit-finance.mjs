import { execFile } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { delimiter, resolve } from 'node:path';
import { promisify } from 'node:util';
function jars(directory) { if (!existsSync(directory)) return []; return readdirSync(directory, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? jars(resolve(directory, entry.name)) : entry.name.endsWith('.jar') && !/-sources|-javadoc/.test(entry.name) ? [resolve(directory, entry.name)] : []); }
const java = process.env.E2E_JAVA_EXE || 'C:/Program Files/Java/jdk-21/bin/java.exe';
const spring = ['spring-core', 'spring-context', 'spring-web', 'spring-beans', 'spring-expression', 'spring-jcl'].flatMap(module => jars(`C:/Users/Admin/.m2/repository/org/springframework/${module}`));
const classpath = [resolve('../../vigo-backend/target/classes'), ...jars('C:/Users/Admin/.m2/repository/org/mongodb'), ...spring].join(delimiter);
try {
  const result = await promisify(execFile)(java, ['--class-path', classpath, resolve('e2e/tools/FinanceWorkbookChecks.java')], { timeout: 30000, windowsHide: true });
  process.stdout.write(result.stdout);
} catch (error) { process.stdout.write(JSON.stringify({ ok: false, unavailable: true, reason: 'Java unit runner unavailable', code: error.code, detail: String(error.stderr || '').slice(0, 160) }) + '\n'); process.exitCode = 1; }
