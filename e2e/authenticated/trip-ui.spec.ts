import { test, expect } from '@playwright/test';
import { authStatePath, e2eEnv, roles } from '../support/env';
import { readSession, referenceTrip, withRoleContext } from '../support/session';

for (const role of roles) {
  test(`${role} | read the reference trip from the dashboard, reload and open it in another tab`, async ({ browser }) => {
    if (role === 'member') test.info().annotations.push({ type: 'case', description: 'VIGO-TRIP-009|full' });
    if (role === 'viewer') test.info().annotations.push({ type: 'case', description: 'VIGO-TRIP-010|full' });
    test.info().annotations.push({ type: 'case', description: 'VIGO-UI-002|full' });
    const trip = referenceTrip();
    await withRoleContext(browser, role, async (context) => {
      const page = await context.newPage();
      await page.goto('/home');
      await page.getByRole('link', { name: trip.name, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`/trips/${trip.id}$`));
      await expect(page.getByRole('banner').getByText(trip.name, { exact: true })).toBeVisible();
      for (const item of trip.itineraryItems) await expect(page.getByText(item.title, { exact: true }).first()).toBeVisible();
      if (role === 'viewer') await expect(page.getByText('Chỉ xem', { exact: true }).first()).toBeVisible();
      await page.reload();
      await expect(page.getByRole('banner').getByText(trip.name, { exact: true })).toBeVisible();
      for (const item of trip.itineraryItems) await expect(page.getByText(item.title, { exact: true }).first()).toBeVisible();
      await test.info().attach(`${role}-trip`, { body: await page.screenshot(), contentType: 'image/png' });
      const other = await context.newPage();
      await other.goto(`/trips/${trip.id}`);
      await expect(other.getByRole('banner').getByText(trip.name, { exact: true })).toBeVisible();
      for (const current of [page, other]) {
        const correctAccount = await current.evaluate((id) => JSON.parse(localStorage.getItem('vigo_user_info') || 'null')?.id === id, readSession(role).user.id);
        expect(correctAccount).toBe(true);
      }
    });
  });

  test(`${role} | activity log opens, refreshes and closes without changing data`, async ({ browser }) => {
    const trip = referenceTrip();
    await withRoleContext(browser, role, async (context) => {
      const page = await context.newPage();
      await page.goto(`/trips/${trip.id}`);
      await page.getByRole('button', { name: 'Xem nhật ký chuyến đi' }).click();
      const dialog = page.getByRole('dialog');
      await expect(dialog.getByRole('heading', { name: 'Nhật ký chuyến đi', exact: true })).toBeVisible();
      await expect(dialog.getByText(/thay đổi được ghi lại/)).toBeVisible();
      const result = page.waitForResponse((response) => response.request().method() === 'GET' && response.url().includes('/activity-logs?'));
      await dialog.getByRole('button', { name: 'Làm mới', exact: true }).click();
      expect((await result).status()).toBe(200);
      await dialog.getByRole('button', { name: 'Đóng cửa sổ' }).click();
      await expect(dialog).not.toBeVisible();
    });
  });

  test(`${role} | album opens with upload controls matching current trip permissions`, async ({ browser }) => {
    test.info().annotations.push({ type: 'case', description: 'VIGO-ALBUM-013|partial' });
    const trip = referenceTrip();
    test.skip(!trip.itineraryItemIds.length, 'No reference activity is available.');
    await withRoleContext(browser, role, async (context) => {
      const page = await context.newPage();
      await page.goto(`/trips/${trip.id}`);
      await page.getByRole('button', { name: /^Xem album ảnh của / }).first().click();
      const dialog = page.getByRole('dialog');
      await expect(dialog.getByRole('heading', { name: 'Ảnh của hoạt động', exact: true })).toBeVisible();
      await expect(dialog.getByText(/^\d+ ảnh$/)).toBeVisible();
      if (role === 'viewer') await expect(dialog.getByRole('form', { name: 'Tải ảnh cho hoạt động' })).toHaveCount(0);
      else await expect(dialog.getByRole('form', { name: 'Tải ảnh cho hoạt động' })).toBeVisible();
      await dialog.getByRole('button', { name: 'Đóng cửa sổ' }).click();
    });
  });
}

for (const width of [360, 768, 1440]) {
  test(`VIGO-UI-007 (partial) | planner primary actions fit a ${width}px viewport`, async ({ browser }) => {
    test.info().annotations.push({ type: 'case', description: 'VIGO-UI-007|partial' });
    const context = await browser.newContext({ baseURL: e2eEnv.baseURL, storageState: authStatePath('viewer'), viewport: { width, height: 900 } });
    try {
      const page = await context.newPage();
      await page.goto(`/trips/${referenceTrip().id}`);
      const button = page.getByRole('button', { name: 'Xem nhật ký chuyến đi' });
      await expect(button).toBeVisible();
      const box = await button.boundingBox();
      expect(Boolean(box && box.x >= 0 && box.x + box.width <= width + 1)).toBe(true);
      await button.click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.getByRole('button', { name: 'Đóng cửa sổ' }).click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    } finally { await context.close(); }
  });
}
