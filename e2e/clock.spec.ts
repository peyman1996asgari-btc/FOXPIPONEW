import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { mockSupabase } from './support/mockSupabase';

const auth = JSON.parse(readFileSync('src/modules/auth/locales/fa.json', 'utf8'));
const OWNER = { email: 'owner@example.test', password: 'long-enough-password', roles: ['owner' as const] };

test('a device clock two hours ahead does not break the sign-in', async ({ page, viewport }) => {
  test.skip(![1440, 390].includes(viewport?.width ?? 0), 'flow tests run on two sizes');
  await page.addInitScript(() => {
    const real = Date.now.bind(Date);
    Date.now = () => real() + 2 * 3600_000;
  });
  const backend = await mockSupabase(page, [OWNER]);
  let refreshes = 0;
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().includes('grant_type=refresh_token')) refreshes++;
  });
  await page.goto('/auth/login');
  await page.getByLabel(auth.fields.email, { exact: true }).fill(OWNER.email);
  await page.getByLabel(auth.fields.password, { exact: true }).fill(OWNER.password);
  await page.getByRole('button', { name: auth.login.submit, exact: true }).click();
  await expect(page).toHaveURL(/\/app$/);
  await page.goto('/admin/admin-modules');
  // Long enough for the client's refresh timer to have run.
  await page.waitForTimeout(4000);
  await expect(page).toHaveURL(/\/admin\/admin-modules$/);
  expect(refreshes).toBe(0);
  expect(backend.users.size).toBe(1);
});
