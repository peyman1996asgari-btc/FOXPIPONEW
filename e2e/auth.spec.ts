import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { mockSupabase, recoveryFragment } from './support/mockSupabase';

// Texts come from the real translation files, so a wording change never breaks these tests.
const read = (file: string) => JSON.parse(readFileSync(file, 'utf8'));
const shell = JSON.parse(readFileSync('src/shells/locales/fa.json', 'utf8')) as { app: { more: string } };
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
    await expect(page.getByText(auth.errors.EMAIL_NOT_CONFIRMED)).toBeVisible();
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
    // On phones sign-out sits in the menu behind "More".
    if ((page.viewportSize()?.width ?? 1024) < 768) {
      await page.getByRole('button', { name: shell.app.more }).click();
    }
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

async function fillRegister(page: Page, email: string, password: string, confirm = password) {
  await page.goto('/auth/register');
  await page.getByLabel(auth.fields.email, { exact: true }).fill(email);
  await page.getByLabel(auth.fields.password, { exact: true }).fill(password);
  await page.getByLabel(auth.fields.confirm, { exact: true }).fill(confirm);
  await page.getByRole('button', { name: auth.register.submit, exact: true }).click();
}

test.describe('password fields', () => {
  test('each field shows and hides its own password', async ({ page }) => {
    await mockSupabase(page);
    await page.goto('/auth/register');
    const password = page.getByLabel(auth.fields.password, { exact: true });
    const confirm = page.getByLabel(auth.fields.confirm, { exact: true });
    await password.fill('Secret-Pass-1');
    await confirm.fill('Secret-Pass-1');
    const toggles = page.getByRole('button', { name: auth.password.show });
    await expect(toggles).toHaveCount(2);
    await toggles.first().click();
    await expect(password).toHaveAttribute('type', 'text');
    await expect(confirm).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: auth.password.hide }).click();
    await expect(password).toHaveAttribute('type', 'password');
  });

  test('the strength meter follows the password: weak, medium, strong', async ({ page }) => {
    await mockSupabase(page);
    await page.goto('/auth/register');
    const field = page.getByLabel(auth.fields.password, { exact: true });
    const meter = page.getByRole('status').filter({ hasText: auth.strength.label });
    await field.fill('abc');
    await expect(meter).toContainText(auth.strength.weak);
    await field.fill('abcdefghij1');
    await expect(meter).toContainText(auth.strength.medium);
    await field.fill('P@ssw0rd!2026#fox');
    await expect(meter).toContainText(auth.strength.strong);
  });

  test('letters of both cases, digits and symbols are all accepted and sent unchanged', async ({ page }) => {
    const backend = await mockSupabase(page);
    const sent: string[] = [];
    page.on('request', (r) => {
      if (r.url().includes('/auth/v1/signup')) sent.push(r.postDataJSON().password);
    });
    await fillRegister(page, 'new@example.test', 'Aa1@#!$%-fox-2026');
    await expect(page).toHaveURL(/\/auth\/verify-email$/);
    expect(sent).toEqual(['Aa1@#!$%-fox-2026']);
    expect(backend.count('/auth/v1/signup')).toBe(1);
  });
});

test.describe('precise error messages (signup answers are faked, not a real Supabase)', () => {
  const cases: [string, { status: number; body: unknown } | 'abort', string][] = [
    [
      'weak password with a reason',
      {
        status: 422,
        body: {
          code: 422,
          error_code: 'weak_password',
          msg: 'weak',
          weak_password: { reasons: ['characters'] },
        },
      },
      auth.errors.WEAK_PASSWORD + ' ' + auth.weak.characters,
    ],
    [
      'an email the server does not accept',
      {
        status: 400,
        body: { code: 400, error_code: 'email_address_invalid', msg: 'Email address is invalid' },
      },
      auth.errors.EMAIL_INVALID,
    ],
    [
      'too many emails',
      { status: 429, body: { code: 429, error_code: 'over_email_send_rate_limit', msg: 'rate limit' } },
      auth.errors.RATE_LIMITED,
    ],
    [
      'captcha failed',
      { status: 400, body: { code: 400, error_code: 'captcha_failed', msg: 'captcha' } },
      auth.errors.CAPTCHA_FAILED,
    ],
    [
      'sign-up turned off',
      { status: 422, body: { code: 422, error_code: 'signup_disabled', msg: 'disabled' } },
      auth.errors.SIGNUP_DISABLED,
    ],
    [
      'a server error such as a failed email send',
      {
        status: 500,
        body: { code: 500, error_code: 'unexpected_failure', msg: 'Error sending confirmation email' },
      },
      auth.errors.SERVER,
    ],
    ['no connection', 'abort', auth.errors.NETWORK],
  ];

  for (const [name, answer, text] of cases) {
    test(`${name}: the person reads the reason, stays on the form and keeps what was typed`, async ({
      page,
    }) => {
      const backend = await mockSupabase(page);
      backend.failNext('POST /auth/v1/signup', answer);
      const logs: string[] = [];
      page.on('console', (m) => logs.push(m.text()));
      await fillRegister(page, 'new@example.test', 'Aa1@#!$%-fox-2026');
      await expect(page.getByRole('alert').filter({ hasText: text })).toBeVisible();
      await expect(page).toHaveURL(/\/auth\/register$/);
      await expect(page.getByLabel(auth.fields.email, { exact: true })).toHaveValue('new@example.test');
      await expect(page.getByLabel(auth.fields.password, { exact: true })).toHaveValue('Aa1@#!$%-fox-2026');
      // The technical cause is in the console (F12), and the password never is.
      expect(logs.join('\n')).toContain('AUTH_');
      expect(logs.join('\n')).not.toContain('Aa1@#!$%-fox-2026');
    });
  }

  test('a server error shows a reference code the person can quote', async ({ page }) => {
    const backend = await mockSupabase(page);
    backend.failNext('POST /auth/v1/signup', {
      status: 500,
      body: { code: 500, error_code: 'unexpected_failure', msg: 'x' },
    });
    await fillRegister(page, 'new@example.test', 'Aa1@#!$%-fox-2026');
    await expect(page.getByRole('alert')).toContainText(/E-[0-9A-F]{6}/);
  });

  test('the form cannot be sent twice while it is sending', async ({ page }) => {
    const backend = await mockSupabase(page);
    await page.route(/127\.0\.0\.1:54321\/auth\/v1\/signup/, async (route) => {
      await new Promise((r) => setTimeout(r, 600));
      await backend.handle(route);
    });
    await page.goto('/auth/register');
    await page.getByLabel(auth.fields.email, { exact: true }).fill('new@example.test');
    await page.getByLabel(auth.fields.password, { exact: true }).fill('Aa1@#!$%-fox-2026');
    await page.getByLabel(auth.fields.confirm, { exact: true }).fill('Aa1@#!$%-fox-2026');
    const submit = page.getByRole('button', { name: auth.register.submit, exact: true });
    await submit.click();
    await expect(submit).toBeDisabled();
    await expect(page).toHaveURL(/\/auth\/verify-email$/);
  });

  test('the "not connected" message does not appear when the site is configured', async ({ page }) => {
    // The e2e build is configured, so this only checks the normal path does not show the not-connected message.
    await mockSupabase(page);
    await fillRegister(page, 'new@example.test', 'Aa1@#!$%-fox-2026');
    await expect(page.getByText(auth.errors.NOT_CONFIGURED)).toHaveCount(0);
  });
});
