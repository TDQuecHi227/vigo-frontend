import { existsSync, mkdirSync, readdirSync, renameSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { hash, json, output, save } from './common.mjs';
const folder = join(output, 'lighthouse'); const archive = join(folder, 'invalid-device'); mkdirSync(archive, { recursive: true });
const corrections = [];
for (const name of readdirSync(folder).filter(n => n.endsWith('.receipt.json'))) {
  const receipt = json(join(folder, name));
  if (receipt.settings.formFactor === receipt.device && receipt.settings.screenEmulation.mobile === (receipt.device === 'mobile')) continue;
  const entry = { id: receipt.id, reason: 'Programmatic Lighthouse API ignored CLI-only preset flag. Actual JSON formFactor=mobile for requested desktop; excluded and rerun with exported desktopConfig.', files: [] };
  for (const file of readdirSync(folder).filter(n => n.startsWith(receipt.id + '.') && !n.includes('/'))) {
    const source = resolve(folder, file); const target = resolve(archive, file);
    if (relative(folder, source).startsWith('..') || relative(archive, target).startsWith('..')) throw new Error('Unsafe archive path');
    if (existsSync(target)) throw new Error('An invalid run archive already exists; refusing to overwrite');
    const sha256 = hash(source); renameSync(source, target); entry.files.push({ original: source, archived: target, sha256 });
  }
  corrections.push(entry);
}
save(join(output, 'configuration-corrections.json'), { at: new Date().toISOString(), corrections, preserveValidMobileRuns: true, abortedRun: 'forgot-password-mobile-1 was interrupted before a receipt/report was emitted; it will run again.' });
console.log(JSON.stringify({ archivedInvalidDesktopRuns: corrections.length }));
