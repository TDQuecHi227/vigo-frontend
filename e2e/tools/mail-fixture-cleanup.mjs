import { execFile } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { delimiter, resolve } from 'node:path';
import { promisify } from 'node:util';
function jars(path) { return existsSync(path) ? readdirSync(path,{withFileTypes:true}).flatMap(p=>p.isDirectory()?jars(resolve(path,p.name)):p.name.endsWith('.jar')&&!/-sources|-javadoc/.test(p.name)?[resolve(path,p.name)]:[]) : []; }
const java=process.env.E2E_JAVA_EXE || 'C:/Program Files/Java/jdk-21/bin/java.exe';
try {
  const result=await promisify(execFile)(java,['--class-path',jars('C:/Users/Admin/.m2/repository/org/mongodb').join(delimiter),resolve('e2e/tools/MailFixtureCleanup.java'),resolve('../../vigo-backend/.env'),resolve(process.argv[2]),process.argv[3]==='--inspect'?'inspect':'cleanup'],{windowsHide:true,timeout:30000});
  process.stdout.write(result.stdout);
} catch {process.stdout.write('{"ok":false}\n');process.exitCode=1;}
