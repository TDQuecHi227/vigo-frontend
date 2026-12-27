import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { BookContext, PrerequisiteError, type Member } from './context';
import { inbox, registerMailAccount } from './mail';
import { type TestSession } from '../support/session';

test('VIGO-MEM-001', { annotation: [{ type: 'workbook-case', description: 'VIGO-MEM-001' }, { type: 'test-level', description: 'Chrome Organizer + người nhận riêng + lời mời qua SMTP/IMAP thật' }] }, async ({ request, browser }) => {
  test.setTimeout(180_000); const c = new BookContext('VIGO-MEM-001', request, browser);
  let cleanupError: unknown;
  try {
    const account = await registerMailAccount(c); const trip = await c.newTrip({ join: true, viewer: true });
    const owner = await c.showTrip(trip); await owner.getByRole('button', { name: 'Mời bạn', exact: true }).click();
    const dialog = owner.getByRole('dialog'); await dialog.getByRole('button', { name: 'Có thể chỉnh sửa', exact: true }).click();
    await dialog.getByLabel('Mời qua email', { exact: true }).fill(account.email);
    const sent = owner.waitForResponse(r => r.request().method() === 'POST' && r.url().endsWith(`/trips/${trip.id}/invitations`));
    await dialog.getByRole('button', { name: 'Gửi', exact: true }).click(); expect((await sent).status()).toBe(201);
    const mail = await inbox(account.email, 'invite'); expect(mail.found).toBe(true); expect(mail.token).toBeTruthy();
    const recipient = account.page; await recipient.goto('/login'); await recipient.getByLabel('Email', { exact: true }).fill(account.email);
    await recipient.getByLabel('Mật khẩu', { exact: true }).fill(account.password);
    const logged = recipient.waitForResponse(r => r.request().method() === 'POST' && r.url().endsWith('/auth/login'));
    await recipient.getByRole('button', { name: 'Đăng nhập', exact: true }).click(); const response = await logged; expect(response.status()).toBe(200);
    const session = (await response.json()).data as TestSession; c.sessions.push(session); await expect(recipient).toHaveURL(/\/home$/);
    await recipient.evaluate(token => { location.assign('/join-trip?token=' + encodeURIComponent(token)); }, mail.token!);
    await recipient.getByRole('button', { name: /Tham gia/i }).click(); await expect(recipient).toHaveURL(new RegExp(`/trips/${trip.id}$`));
    const members = await c.json<Member[]>('organizer', 'GET', `/trips/${trip.id}/members`);
    expect(members.filter(member => member.userId === session.user.id)).toHaveLength(1); expect(members.find(member => member.userId === session.user.id)?.role).toBe('MEMBER');
    await owner.reload(); await owner.getByRole('button', { name: 'Quản lý thành viên chuyến đi', exact: true }).click();
    const manage=owner.getByRole('dialog').getByRole('button',{name:/^Quản lý bạn đồng hành/});if(await manage.getAttribute('aria-expanded')==='false')await manage.click();
    await expect(owner.getByRole('dialog').getByText(account.email, { exact: true })).toHaveCount(1);
    c.note('Organizer gửi lời mời MEMBER bằng UI; thư thật đến đúng alias người nhận. Người nhận đăng nhập và chấp nhận link từ thư; danh sách API và UI sau reload có đúng một thành viên mới, role MEMBER.');
  } catch (error) {
    if (error instanceof PrerequisiteError) test.skip(true, error.message);
    test.info().annotations.push({ type: 'handler-failed', description: String(error) }); throw error;
  } finally {
    test.info().annotations.push({ type: 'observation', description: c.notes.join('\n') });
    const page = c.contexts.flatMap(context => context.pages()).filter(p => !p.isClosed()).at(-1);
    if (page) { const directory = resolve(process.env.E2E_WORKBOOK_RUN_DIR!, 'evidence'); mkdirSync(directory, { recursive: true }); const path = resolve(directory, 'VIGO-MEM-001.png'); await page.screenshot({ path }).then(() => test.info().attach('case-screenshot', { path, contentType: 'image/png' })).catch(() => undefined); }
    try { await c.cleanup(); } catch (error) { test.info().annotations.push({ type: 'cleanup-failed', description: String(error) }); cleanupError=error; }
  }
  if(cleanupError)throw cleanupError;
});
