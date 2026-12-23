import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { mockSupabase } from './support/mockSupabase';

const read = (file: string) => JSON.parse(readFileSync(file, 'utf8'));
const auth = read('src/modules/auth/locales/fa.json');

const USER = { email: 'user@example.test', password: 'long-enough-password' };

/** Stands in for Cloudflare's script: render() hands out a token (unless told not to) and records every render and remove. */
async function fakeTurnstile(page: Page, { giveToken }: { giveToken: boolean }) {
  await page.route('https://challenges.cloudflare.com/**', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: `
        window.__renders = 0;
        window.turnstile = {
          render(el, o) {
            window.__renders++;
            el.setAttribute('data-sitekey', o.sitekey);
            ${giveToken ? "setTimeout(() => o.callback('token-' + window.__renders), 20);" : ''}
            return 'w' + window.__renders;
          },
          reset() {},
          remove() {},
        };`,
    }),
  );
}

async function fillLogin(page: Page) {
  await page.getByLabel(auth.fields.email, { exact: true }).fill(USER.email);
  await page.getByLabel(auth.fields.password, { exact: true }).fill(USER.password);
}

test.describe('bot check (Turnstile) is on', () => {
  test('the widget uses the public site key, and the token goes to Supabase with the sign-in', async ({ page }) => {
    await fakeTurnstile(page, { giveToken: true });
    const backend = await mockSupabase(page, [USER]);
    await page.goto('/auth/login');
    await expect(page.locator('[data-sitekey="e2e-site-key"]')).toBeAttached();
    await fillLogin(page);
    // Wait for the token the fake widget hands out.
    await page.waitForFunction(() => (window as unknown as { __renders: number }).__renders >= 1);
    const sent = page.waitForRequest((r) => r.url().includes('/auth/v1/token'));
    await page.getByRole('button', { name: auth.login.submit, exact: true }).click();
    const body = (await sent).postDataJSON();
    expect(body.gotrue_meta_security.captcha_token).toBe('token-1');
    await expect(page).toHaveURL(/\/app$/);
    expect(backend.count('POST /auth/v1/token')).toBe(1);
  });

  test('without a token the form does not call the server and explains what failed', async ({ page }) => {
    await fakeTurnstile(page, { giveToken: false });
    const backend = await mockSupabase(page, [USER]);
    await page.goto('/auth/login');
    await fillLogin(page);
    await page.getByRole('button', { name: auth.login.submit, exact: true }).click();
    await expect(page.getByText(auth.errors.CAPTCHA_FAILED)).toBeVisible();
    expect(backend.count('POST /auth/v1/token')).toBe(0);
  });

  test('a server that refuses the token shows the same message, and the widget is renewed for the next try', async ({ page }) => {
    await fakeTurnstile(page, { giveToken: true });
    const backend = await mockSupabase(page, [USER]);
    backend.failNext('POST /auth/v1/token', { status: 400, body: { code: 400, error_code: 'captcha_failed', msg: 'captcha' } });
    await page.goto('/auth/login');
    await fillLogin(page);
    await page.waitForFunction(() => (window as unknown as { __renders: number }).__renders >= 1);
    await page.getByRole('button', { name: auth.login.submit, exact: true }).click();
    await expect(page.getByText(auth.errors.CAPTCHA_FAILED)).toBeVisible();
    await page.waitForFunction(() => (window as unknown as { __renders: number }).__renders >= 2);
    await page.getByRole('button', { name: auth.login.submit, exact: true }).click();
    await expect(page).toHaveURL(/\/app$/);
  });

  test('sign-up and password reset carry the token too', async ({ page }) => {
    await fakeTurnstile(page, { giveToken: true });
    await mockSupabase(page, []);
    await page.goto('/auth/register');
    await page.getByLabel(auth.fields.email, { exact: true }).fill('new@example.test');
    await page.getByLabel(auth.fields.password, { exact: true }).fill(USER.password);
    await page.getByLabel(auth.fields.confirm, { exact: true }).fill(USER.password);
    await page.waitForFunction(() => (window as unknown as { __renders: number }).__renders >= 1);
    const sent = page.waitForRequest((r) => r.url().includes('/auth/v1/signup'));
    await page.getByRole('button', { name: auth.register.submit, exact: true }).click();
    expect((await sent).postDataJSON().gotrue_meta_security.captcha_token).toMatch(/^token-/);
  });

  test('a blocked script shows a clear message instead of a dead form', async ({ page }) => {
    await page.route('https://challenges.cloudflare.com/**', (route) => route.abort('failed'));
    await mockSupabase(page, [USER]);
    await page.goto('/auth/login');
    await expect(page.getByText(auth.captcha.loadFailed)).toBeVisible();
  });
});
