import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { expect } from '@playwright/test';
import { apiURL, type TestSession } from '../support/session';
import type { BookContext } from './context';

const execute = promisify(execFile);
export interface IsolatedUser { id: string; email: string; password: string; session: TestSession }
export async function isolatedUsers(c: BookContext, count = 1): Promise<IsolatedUser[]> {
  const receipt = randomUUID();
  const call = async (mode: string) => {
    const response = await execute(process.execPath, [resolve('e2e/tools/mongo-fixture.mjs'), mode, receipt, '', String(count)], { timeout: 40_000, windowsHide: true });
    return JSON.parse(response.stdout.trim());
  };
  // Receipts are written before insertion; cleanup is registered before preparing users.
  c.cleanupTasks.push(async () => { expect((await call('cleanup-users')).ok).toBe(true); });
  const data = await call('create-users') as { ok: boolean; users: IsolatedUser[] };
  expect(data.ok).toBe(true);
  for (const user of data.users) {
    const response = await c.request.post(apiURL('/auth/login'), { data: { email: user.email, password: user.password } });
    expect(response.status(), 'Login a separately prepared verified USER fixture').toBe(200);
    user.session = (await response.json()).data as TestSession;
    // Exact sessions belong to disposable users and are removed with their receipts.
    expect(user.session.user.id).toBe(user.id);
  }
  c.note(`Chuẩn bị ${count} USER LOCAL đã xác minh riêng bằng fixture DB, đăng nhập qua API thật; không dùng bước này để kết luận đăng ký/xác minh email đạt.`);
  return data.users;
}
