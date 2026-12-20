import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { mockSupabase, recoveryFragment } from './support/mockSupabase';

// Texts come from the real translation files, so a wording change never breaks these tests.
const read = (file: string) => JSON.parse(readFileSync(file, 'utf8'));
const auth = read('src/modules/auth/locales/fa.json');
const common = read('src/core/i18n/locales/fa.json');

const PASSWORD = 'long-enough-password';
const USER = { email: 'user@example.test', password: PASSWORD };
const ADMIN = { email: 'admin@example.test', password: PASSWORD, roles: ['admin' as const] };

// The sign-in flows run once, on a desktop and on a phone size; layout of the pages is covered by smoke.spec.ts on all sizes.
test.beforeEach(({ viewport }) => {
  // 1440 wide = project 1440x900, 390 wide = project 390x844.
  test.skip(![1440, 390].includes(viewport?.width ?? 0), 'flow tests run on two sizes');
});

async function fillLogin(page: Page, email: string, password: string) {
  await page.getByLabel(auth.fields.email, { exact: true }).fill(email);
  await page.getByLabel(auth.fields.password, { exact: true }).fill(password);
  await page.getByRole('button', { name: auth.login.submit, exact: true }).click();
}

test.describe('registration and email confirmation', () => {
  test('sign-up always ends on the "check your email" page, also for an email that already exists', async ({
    page,
  }) => {
    const backend = await mockSupabase(page, [USER]);
    for (const email of ['new@example.test', USER.email]) {
      await page.goto('/auth/register');
      await page.getByLabel(auth.fields.email, { exact: true }).fill(email);
      await page.getByLabel(auth.fields.password, { exact: true }).fill(PASSWORD);
      await page.getByLabel(auth.fields.confirm, { exact: true }).fill(PASSWORD);
      await page.getByRole('button', { name: auth.register.submit, exact: true }).click();
      await expect(page).toHaveURL(/\/auth\/verify-email$/);
      await expect(page.getByRole('heading', { name: auth.verify.title })).toBeVisible();
    }
    expect(backend.count('POST /auth/v1/signup')).toBe(2);
  });

  test('the resend button waits 60 seconds first', async ({ page }) => {
    await mockSupabase(page);
    await page.goto('/auth/register');
    await page.getByLabel(auth.fields.email, { exact: true }).fill('new@example.test');
    await page.getByLabel(auth.fields.password, { exact: true }).fill(PASSWORD);
    await page.getByLabel(auth.fields.confirm, { exact: true }).fill(PASSWORD);
    await page.getByRole('button', { name: auth.register.submit, exact: true }).click();
    const resend = page.getByRole('button', { name: /^ارسال دوباره/ });
    await expect(resend).toBeDisabled();
    await expect(resend).toContainText('(');
  });

  test('a short password or a different repeat is stopped in the form, with no request sent', async ({
    page,
  }) => {
    const backend = await mockSupabase(page);
    await page.goto('/auth/register');
    await page.getByLabel(auth.fields.email, { exact: true }).fill('new@example.test');
    await page.getByLabel(auth.fields.password, { exact: true }).fill('short');
    await page.getByLabel(auth.fields.confirm, { exact: true }).fill('different');
    await page.getByRole('button', { name: auth.register.submit, exact: true }).click();
    await expect(page.getByText(auth.validation.passwordShort)).toBeVisible();
    await expect(page).toHaveURL(/\/auth\/register$/);
    expect(backend.count('/auth/v1/signup')).toBe(0);
  });

  test('an email that is not confirmed yet cannot sign in; after confirming it can', async ({ page }) => {
    const backend = await mockSupabase(page, [{ ...USER, confirmed: false }]);
    await page.goto('/auth/login');
    await fillLogin(page, USER.email, PASSWORD);
    await expect(page.getByText(auth.login.failed)).toBeVisible();
    backend.confirm(USER.email);
    await fillLogin(page, USER.email, PASSWORD);
    await expect(page).toHaveURL(/\/app$/);
  });
});

test.describe('sign in, sign out and the guards', () => {
  test('a wrong password and an unknown email give the very same message', async ({ page }) => {
    await mockSupabase(page, [USER]);
    await page.goto('/auth/login');
    await fillLogin(page, USER.email, 'wrong-password-1');
    const wrongPassword = await page.getByRole('alert').first().textContent();
    await page.goto('/auth/login');
    await fillLogin(page, 'nobody@example.test', 'wrong-password-1');
    const unknownEmail = await page.getByRole('alert').first().textContent();
    expect(wrongPassword).toBe(auth.login.failed);
    expect(unknownEmail).toBe(wrongPassword);
    await expect(page).toHaveURL(/\/auth\/login$/);
  });

  test('sign in goes to /app, the session survives a reload, sign out goes back to login', async ({
    page,
  }) => {
    await mockSupabase(page, [USER]);
    await page.goto('/auth/login');
    await fillLogin(page, USER.email, PASSWORD);
    await expect(page).toHaveURL(/\/app$/);
    await expect(page.locator('h1').first()).toBeVisible();

    await page.reload();
    await expect(page).toHaveURL(/\/app$/);
    await expect(page.getByRole('button', { name: auth.signOut }).first()).toBeVisible();

    await page.getByRole('button', { name: auth.signOut }).first().click();
    await expect(page).toHaveURL(/\/auth\/login$/);

    await page.goto('/app');
    await expect(page).toHaveURL(/\/auth\/login\?next=%2Fapp$/);
  });

  test('a signed-out person asking for a page is sent to login and then back to that page (next)', async ({
    page,
  }) => {
    await mockSupabase(page, [USER]);
    await page.goto('/app/journal');
    await expect(page).toHaveURL(/\/auth\/login\?next=%2Fapp%2Fjournal$/);
    await fillLogin(page, USER.email, PASSWORD);
    await expect(page).toHaveURL(/\/app\/journal$/);
  });

  for (const evil of [
    '//evil.example/app',
    'https://evil.example/app',
    'javascript:alert(1)',
    '/auth/register',
  ]) {
    test(`a harmful next (${evil}) is ignored: the person lands on /app`, async ({ page }) => {
      await mockSupabase(page, [USER]);
      await page.goto(`/auth/login?next=${encodeURIComponent(evil)}`);
      await fillLogin(page, USER.email, PASSWORD);
      await expect(page).toHaveURL(/localhost:4173\/app$/);
    });
  }

  test('an ordinary person on /admin gets "no access"; an admin gets the admin area', async ({
    page,
    browser,
  }) => {
    await mockSupabase(page, [USER, ADMIN], USER.email);
    await page.goto('/admin');
    await expect(page.getByText(common.forbidden.title)).toBeVisible();
    await expect(page.getByText(common.forbidden.text)).toBeVisible();

    const adminPage = await browser.newPage();
    await mockSupabase(adminPage, [USER, ADMIN], ADMIN.email);
    await adminPage.goto('/admin');
    await expect(adminPage).toHaveURL(/\/admin$/);
    await expect(adminPage.getByText(common.forbidden.title)).toHaveCount(0);
    await adminPage.close();
  });

  test('a signed-in person who opens the login page is sent on to /app', async ({ page }) => {
    await mockSupabase(page, [USER], USER.email);
    await page.goto('/auth/login');
    await expect(page).toHaveURL(/\/app$/);
  });
});

test.describe('password recovery', () => {
  test('forgot-password gives the same message for a known and an unknown email', async ({ page }) => {
    const backend = await mockSupabase(page, [USER]);
    const messages: string[] = [];
    for (const email of [USER.email, 'nobody@example.test']) {
      await page.goto('/auth/forgot-password');
      await page.getByLabel(auth.fields.email, { exact: true }).fill(email);
      await page.getByRole('button', { name: auth.forgot.submit }).click();
      await expect(page.getByText(auth.forgot.sent)).toBeVisible();
      messages.push((await page.getByRole('status').first().textContent()) ?? '');
    }
    expect(messages[0]).toBe(messages[1]);
    expect(backend.count('POST /auth/v1/recover')).toBe(2);
  });

  test('the reset page without a recovery link goes back to forgot-password', async ({ page }) => {
    await mockSupabase(page, [USER]);
    await page.goto('/auth/reset-password');
    await expect(page).toHaveURL(/\/auth\/forgot-password$/);
  });

  test('with a recovery link the person sets a new password and can sign in with it', async ({ page }) => {
    const backend = await mockSupabase(page, [USER]);
    await page.goto(`/auth/reset-password${recoveryFragment(backend, USER.email)}`);
    await expect(page.getByRole('heading', { name: auth.reset.title })).toBeVisible();
    await page.getByLabel(auth.fields.newPassword, { exact: true }).fill('brand-new-password-1');
    await page.getByLabel(auth.fields.confirm, { exact: true }).fill('brand-new-password-1');
    await page.getByRole('button', { name: auth.reset.submit }).click();
    await expect(page).toHaveURL(/\/app$/);
    expect(backend.users.get(USER.email)?.password).toBe('brand-new-password-1');
  });
});
