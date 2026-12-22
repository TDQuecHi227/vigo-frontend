import { test, expect } from '@playwright/test';
import { apiURL } from '../support/session';

test('VIGO-AUTH-025 (partial) | protected data is not returned without a bearer token', async ({ request }) => {
  test.info().annotations.push({ type: 'case', description: 'VIGO-AUTH-025|partial' });
  const response = await request.get(apiURL('/auth/me'));
  expect(response.status()).toBe(401);
  const text = await response.text();
  expect(/accessToken|refreshToken|displayName|stackTrace/i.test(text)).toBe(false);
});

test('VIGO-AUTH-028 | malformed authorization variants are rejected without internal details', async ({ request }) => {
  test.info().annotations.push({ type: 'case', description: 'VIGO-AUTH-028|full' });
  for (const header of ['Bearer', 'Bearer not-a-jwt']) {
    const response = await request.get(apiURL('/auth/me'), { headers: { Authorization: header } });
    expect(response.status()).toBe(401);
    const text = await response.text();
    expect(/accessToken|refreshToken|displayName|stackTrace|java\.lang\./i.test(text)).toBe(false);
  }
});
