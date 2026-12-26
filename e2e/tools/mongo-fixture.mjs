import { execFile } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { delimiter, resolve } from 'node:path';
import { promisify } from 'node:util';

const execute = promisify(execFile);
function jars(directory) {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? jars(resolve(directory, entry.name)) : entry.name.endsWith('.jar') ? [resolve(directory, entry.name)] : []);
}
const java = process.env.E2E_JAVA_EXE || (existsSync('C:/Program Files/Java/jdk-21/bin/java.exe') ? 'C:/Program Files/Java/jdk-21/bin/java.exe' : 'java');
const repository = process.env.E2E_MONGO_DRIVER_DIR || 'C:/Users/Admin/.m2/repository/org/mongodb';
const mode = process.argv[2] || 'ping';
const registry = resolve(process.env.E2E_FIXTURE_REGISTRY || '.qa.local/workbook-run/owned-trips.json');
if (!registry.toLowerCase().startsWith(resolve('.qa.local').toLowerCase() + '\\')) throw new Error('Fixture registry must stay inside the local QA directory.');
try {
  const extra = ['C:/Users/Admin/.m2/repository/org/springframework/security/spring-security-crypto', 'C:/Users/Admin/.m2/repository/org/springframework/spring-jcl'].flatMap(jars);
  const result = await execute(java, ['--class-path', [...jars(repository), ...extra].join(delimiter), resolve('e2e/tools/MongoFixtureTool.java'), resolve('../../vigo-backend/.env'), mode, process.argv[3] || '', registry, process.argv[4] || '', process.argv[5] || '1'], { timeout: 30_000, windowsHide: true });
  process.stdout.write(result.stdout);
} catch { process.stdout.write('{"ok":false,"reason":"Fixture database operation unavailable"}\n'); process.exitCode = 1; }
