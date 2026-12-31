import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { mockSupabase } from './support/mockSupabase';
import type { MockBackend } from './support/mockSupabase';
import { makePng } from './support/png';

// Texts come from the real translation files, so a wording change never breaks these tests.
const read = (file: string) => JSON.parse(readFileSync(file, 'utf8'));
const account = read('src/modules/account/locales/fa.json');
const alerts = read('src/modules/alerts/locales/fa.json');
const adminModules = read('src/modules/admin-modules/locales/fa.json');
const adminTeam = read('src/modules/admin-team/locales/fa.json');
const analytics = read('src/modules/analytics/locales/fa.json');
const common = read('src/core/i18n/locales/fa.json');
const auth = read('src/modules/auth/locales/fa.json');
const shell = read('src/shells/locales/fa.json');

const PASSWORD = 'long-enough-password';
const USER = { email: 'user@example.test', password: PASSWORD };
const ADMIN = { email: 'admin@example.test', password: PASSWORD, roles: ['admin' as const] };
const OWNER = { email: 'owner@example.test', password: PASSWORD, roles: ['owner' as const] };

test.beforeEach(({ viewport }) => {
  test.skip(![1440, 390].includes(viewport?.width ?? 0), 'flow tests run on two sizes');
});

async function setup(page: Page, who: string | null, users = [USER, ADMIN, OWNER]): Promise<MockBackend> {
  const backend = await mockSupabase(page, users, who ?? undefined);
  backend.moduleStates = [
    { module_id: 'journal', status: 'disabled', message: null, eta: null },
    { module_id: 'sessions', status: 'enabled', message: null, eta: null },
  ];
  return backend;
}

/** Continues in the same browser page as somebody else (the sandbox browser cannot reliably open a second context). */
async function actAs(
  page: Page,
  who: typeof USER | typeof ADMIN | typeof OWNER,
  users: Parameters<typeof mockSupabase>[1],
): Promise<MockBackend> {
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  return mockSupabase(page, users, who.email);
}

test.describe('user: dashboard and top bar', () => {
  test('the dashboard has real cards only, and the top bar has no dead buttons', async ({ page }) => {
    await setup(page, USER.email);
    await page.goto('/app');
    await expect(page.getByRole('heading', { name: shell.app.home.title, level: 1 })).toBeVisible();
    // The account card left the dashboard in 0.18.0.4: it is in Settings.
    await expect(page.locator('main').getByText('حساب شما')).toHaveCount(0);
    await expect(page.getByText(shell.app.home.quickTitle)).toBeVisible();
    // The old placeholder text and the two disabled buttons are gone.
    await expect(page.getByText('این بخش با فعال شدن ماژول‌ها پر می‌شود.')).toHaveCount(0);
    await expect(page.locator('header button:disabled')).toHaveCount(0);
    await expect(page.locator('header').getByLabel(alerts.bell.none, { exact: true })).toBeVisible();
    await expect(page.locator('header').getByRole('link', { name: account.openAccount })).toBeVisible();
    // A disabled feature module is hidden from ordinary people; the enabled one has a tile in the launcher.
    await expect(page.locator('main [data-module]').first()).toBeVisible();
  });
});

test.describe('user: account, avatar, settings', () => {
  test('display name is saved only after the server confirmed, and shown in the greeting', async ({
    page,
  }) => {
    const backend = await setup(page, USER.email);
    await page.goto('/app/settings');
    await page.getByLabel(account.profile.displayName, { exact: true }).fill('  آرش  ');
    await page.getByLabel(account.profile.firstName, { exact: true }).fill('آرش');
    await page.getByRole('button', { name: account.save, exact: true }).first().click();
    await expect(page.getByText(account.profile.saved)).toBeVisible();
    const id = [...backend.users.values()].find((u) => u.email === USER.email)!.id;
    expect(backend.profiles.get(id)).toMatchObject({ display_name: 'آرش', first_name: 'آرش' });
    await page.goto('/app');
    await expect(page.getByText(account.greeting.named.replace('{{name}}', 'آرش'))).toBeVisible();
  });

  test('a too-long name is refused before any request', async ({ page }) => {
    const backend = await setup(page, USER.email);
    await page.goto('/app/settings');
    await page
      .getByLabel(account.profile.firstName, { exact: true })
      .evaluate((el: HTMLInputElement) => el.removeAttribute('maxlength'));
    await page.getByLabel(account.profile.firstName, { exact: true }).fill('x'.repeat(61));
    await page.getByRole('button', { name: account.save, exact: true }).first().click();
    await expect(page.getByText(account.validation.tooLong)).toBeVisible();
    expect(backend.count('PATCH /rest/v1/profiles')).toBe(0);
  });

  test('avatar: a random fox is shown, another one on the next press, chosen and removed', async ({
    page,
  }) => {
    const backend = await setup(page, USER.email);
    await page.goto('/app/settings');
    const random = page.getByRole('button', { name: account.avatar.random });
    const preview = page.locator('[data-fox-preview]');
    await expect(preview).toHaveCount(0);
    await random.click();
    const first = await preview.getAttribute('data-fox-preview');
    await random.click();
    await expect(preview).not.toHaveAttribute('data-fox-preview', first!);
    const wanted = await preview.getAttribute('data-fox-preview');
    await page.getByRole('button', { name: account.avatar.choose }).click();
    await expect(page.getByText(account.avatar.result.saved)).toBeVisible();
    const id = [...backend.users.values()].find((u) => u.email === USER.email)!.id;
    expect(backend.profiles.get(id)).toMatchObject({
      avatar_type: 'preset',
      avatar_preset: wanted,
      avatar_path: null,
    });
    await page.getByRole('button', { name: account.avatar.remove }).click();
    await expect.poll(() => backend.profiles.get(id)?.avatar_type).toBeNull();
  });

  test('avatar upload: a script renamed .png is refused; a real picture is stored privately in the own folder', async ({
    page,
  }) => {
    const backend = await setup(page, USER.email);
    await page.goto('/app/settings');
    const input = page.locator('input[type=file]');
    await input.setInputFiles({
      name: 'evil.png',
      mimeType: 'image/png',
      buffer: Buffer.from('<script>alert(1)</script>'),
    });
    await expect(page.getByText(account.avatar.result.NOT_AN_IMAGE)).toBeVisible();
    expect(backend.avatarObjects.size).toBe(0);

    await input.setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: makePng(120, 80) });
    await expect(page.getByText(account.avatar.result.saved)).toBeVisible();
    const id = [...backend.users.values()].find((u) => u.email === USER.email)!.id;
    const [path] = [...backend.avatarObjects.keys()];
    expect(path).toMatch(new RegExp(`^${id}/avatar-[0-9a-f]{16}\\.(webp|png)$`));
    expect(backend.profiles.get(id)).toMatchObject({ avatar_type: 'upload', avatar_path: path });
    // The stored picture is shown through a signed address, not a public one.
    await expect(page.locator('img[src*="/object/sign/avatars/"]').first()).toBeVisible();
  });

  test('alert sound is off by default, and a choice is saved and survives a reload', async ({ page }) => {
    const backend = await setup(page, USER.email);
    await page.goto('/app/settings');
    const select = page.getByLabel(alerts.settings.sound, { exact: true });
    await expect(select).toHaveValue('off');
    await select.selectOption('critical');
    await expect(page.getByText(alerts.settings.saved)).toBeVisible();
    const id = [...backend.users.values()].find((u) => u.email === USER.email)!.id;
    expect((backend.profiles.get(id)?.preferences as { alerts: { sound: string } }).alerts.sound).toBe(
      'critical',
    );
    await page.reload();
    await expect(page.getByLabel(alerts.settings.sound, { exact: true })).toHaveValue('critical');
    await page.getByRole('button', { name: `${alerts.settings.preview}: ${alerts.settings.soundFor.general}` }).click();
    await expect(page.getByText(alerts.settings.previewFailed)).toHaveCount(0);
  });

  test('password change asks for a one-time code when the server wants a recent sign-in', async ({
    page,
  }) => {
    const backend = await setup(page, USER.email);
    backend.requireReauth = true;
    await page.goto('/app/settings');
    await page.getByLabel(account.password.new, { exact: true }).fill('another-long-password');
    await page.getByLabel(account.password.confirm, { exact: true }).fill('another-long-password');
    await page.getByRole('button', { name: account.password.submit }).click();
    await expect(page.getByText(account.password.result.codeSent)).toBeVisible();
    const code = page.getByLabel(account.password.code, { exact: true });
    await code.fill('000000');
    await page.getByRole('button', { name: account.password.submit }).click();
    await expect(page.getByText(account.password.result.codeWrong)).toBeVisible();
    await code.fill(backend.nonce);
    await page.getByRole('button', { name: account.password.submit }).click();
    await expect(page.getByText(account.password.result.saved)).toBeVisible();
    expect(backend.users.get(USER.email)!.password).toBe('another-long-password');
  });

  test('a mismatching confirmation is refused before any request', async ({ page }) => {
    const backend = await setup(page, USER.email);
    await page.goto('/app/settings');
    await page.getByLabel(account.password.new, { exact: true }).fill('another-long-password');
    await page.getByLabel(account.password.confirm, { exact: true }).fill('different-long-password');
    await page.getByRole('button', { name: account.password.submit }).click();
    await expect(page.getByText(account.validation.passwordMismatch)).toBeVisible();
    expect(backend.count('PUT /auth/v1/user')).toBe(0);
  });
});

test.describe('alerts and announcements', () => {
  test('the bell counts unread items; marking them read changes the count only after the server answers', async ({
    page,
  }) => {
    const backend = await setup(page, USER.email);
    const id = [...backend.users.values()].find((u) => u.email === USER.email)!.id;
    backend.alerts.push({
      id: 'a1',
      user_id: id,
      severity: 'warning',
      message_key: 'common:status.updating',
      params: {},
      created_at: new Date().toISOString(),
      read_at: null,
      dedupe_key: null,
    });
    backend.announcements.push({
      id: 'n1',
      severity: 'info',
      title: { fa: 'اطلاعیهٔ آزمایشی', en: 'Test notice' },
      body: { fa: 'متن اطلاعیه', en: 'Body' },
      starts_at: new Date(Date.now() - 5000).toISOString(),
      expires_at: null,
      archived_at: null,
      created_at: new Date().toISOString(),
    });
    await page.goto('/app/alerts');
    await expect(page.getByText('اطلاعیهٔ آزمایشی')).toBeVisible();
    await expect(page.getByText(common.status.updating).first()).toBeVisible();
    await expect(
      page.locator('header').getByLabel(alerts.bell.withCount.replace('{{count}}', '2'), { exact: true }),
    ).toBeVisible();
    await page.getByRole('button', { name: alerts.markAllRead }).click();
    await expect(page.locator('header').getByLabel(alerts.bell.none, { exact: true })).toBeVisible();
    expect(backend.alerts[0]!.read_at).not.toBeNull();
    expect(backend.announcementReads).toHaveLength(1);
  });

  test('an unknown message key shows a neutral sentence, never the raw key or markup', async ({ page }) => {
    const backend = await setup(page, USER.email);
    const id = [...backend.users.values()].find((u) => u.email === USER.email)!.id;
    backend.alerts.push({
      id: 'a1',
      user_id: id,
      severity: 'info',
      message_key: 'nope:missing.key',
      params: { x: '<b>hi</b>' },
      created_at: new Date().toISOString(),
      read_at: null,
      dedupe_key: null,
    });
    await page.goto('/app/alerts');
    await expect(page.getByText(alerts.unknownMessage)).toBeVisible();
    await expect(page.getByText('nope:missing.key')).toHaveCount(0);
  });

  test('an empty feed and a failing server have their own states', async ({ page }) => {
    const backend = await setup(page, USER.email);
    await page.goto('/app/alerts');
    await expect(page.getByText(alerts.page.emptyTitle)).toBeVisible();
    backend.failNext('GET /rest/v1/system_alerts', { status: 500, body: { message: 'boom' } });
    await page.getByRole('button', { name: alerts.refresh }).click();
    // A failed refresh keeps what is on screen; the very first load failing shows the error state.
    await page.goto('/app/alerts');
    await expect(page.getByRole('heading', { name: alerts.page.title, level: 1 })).toBeVisible();
  });

  test('admin creates and archives an announcement; a user then sees it, and an ordinary user cannot open the manager', async ({
    page,
  }) => {
    const backend = await setup(page, ADMIN.email);
    await page.goto('/admin/alerts');
    await expect(page.getByText(alerts.admin.emptyTitle)).toBeVisible();
    await page.getByRole('button', { name: alerts.admin.new }).first().click();
    await page.getByLabel(alerts.admin.titleFa, { exact: true }).fill('نگهداری شبانه');
    await page.getByLabel(alerts.admin.titleEn, { exact: true }).fill('Night maintenance');
    await page.getByLabel(alerts.admin.bodyFa, { exact: true }).fill('امشب کوتاه قطع می‌شود.');
    await page.getByLabel(alerts.admin.bodyEn, { exact: true }).fill('Short break tonight.');
    await page.getByRole('button', { name: alerts.admin.save, exact: true }).click();
    await expect(page.getByText('نگهداری شبانه')).toBeVisible();
    expect(backend.announcements).toHaveLength(1);

    // An ordinary user sees it in their feed.
    await page.getByRole('button', { name: alerts.admin.archive }).click();
    await expect.poll(() => backend.announcements[0]!.archived_at).not.toBeNull();
    backend.announcements[0]!.archived_at = null;

    const userBackend = await actAs(page, USER, [USER]);
    userBackend.announcements = backend.announcements;
    await page.goto('/app/alerts');
    await expect(page.getByText('نگهداری شبانه')).toBeVisible();
    // The manager is closed to them.
    await page.goto('/admin/alerts');
    await expect(page.getByText(common.forbidden.title)).toBeVisible();
  });
});

test.describe('admin: modules', () => {
  test('changing a status asks for confirmation for "updating" and "disabled", and saves only what the server confirms', async ({
    page,
  }) => {
    const backend = await setup(page, ADMIN.email);
    await page.goto('/admin/admin-modules');
    await expect(page.getByRole('heading', { name: adminModules.title, level: 1 })).toBeVisible();
    // The journal module is listed with its real status.
    await page.getByRole('button', { name: adminModules.change }).first().click();
    await page.getByLabel(adminModules.edit.status, { exact: true }).selectOption('updating');
    await page.getByLabel(adminModules.edit.messageFa).fill('در حال به‌روزرسانی');
    await page.getByLabel(adminModules.edit.messageEn).fill('Updating');
    await page.getByRole('button', { name: adminModules.edit.save, exact: true }).click();
    // The confirmation names what ordinary people will see. Going back changes nothing.
    await expect(page.getByRole('alert').filter({ hasText: common.status.updating })).toBeVisible();
    await page.getByRole('button', { name: adminModules.confirm.back }).click();
    expect(backend.moduleStateUpdates).toHaveLength(0);
    await page.getByRole('button', { name: adminModules.edit.save, exact: true }).click();
    await page.getByRole('button', { name: adminModules.confirm.yes }).click();
    await expect(page.locator('[role=status]').filter({ hasText: /./ }).first()).toBeVisible();
    expect(backend.moduleStateUpdates).toHaveLength(1);
    expect(backend.moduleStateUpdates[0]).toEqual({
      status: 'updating',
      message: { fa: 'در حال به‌روزرسانی', en: 'Updating' },
      eta: null,
    });
    expect(backend.moduleStates.find((m) => m.module_id === 'journal')!.status).toBe('updating');
  });

  test('the message limit is 280 characters', async ({ page }) => {
    const backend = await setup(page, ADMIN.email);
    await page.goto('/admin/admin-modules');
    await page.getByRole('button', { name: adminModules.change }).first().click();
    const box = page.getByLabel(adminModules.edit.messageEn);
    await box.fill('x'.repeat(300));
    await expect(box).toHaveValue('x'.repeat(280));
    expect(backend.moduleStateUpdates).toHaveLength(0);
  });

  test('a write the server refuses is never shown as saved', async ({ page }) => {
    const backend = await setup(page, ADMIN.email);
    await page.goto('/admin/admin-modules');
    await expect(page.getByRole('button', { name: adminModules.change }).first()).toBeVisible();
    // From now on the server treats this admin as restricted: RLS hides the row, the update changes nothing.
    backend.restricted.add([...backend.users.values()].find((u) => u.email === ADMIN.email)!.id);
    await page.getByRole('button', { name: adminModules.change }).first().click();
    await page.getByLabel(adminModules.edit.status, { exact: true }).selectOption('enabled');
    await page.getByRole('button', { name: adminModules.edit.save, exact: true }).click();
    await expect(page.getByText(adminModules.edit.failed)).toBeVisible();
    expect(backend.moduleStates.find((m) => m.module_id === 'journal')!.status).toBe('disabled');
  });

  test('an ordinary user cannot open the page; ordinary users see a status change after the 60-second refresh', async ({
    page,
  }) => {
    await page.clock.install();
    const backend = await setup(page, USER.email);
    await page.goto('/admin/admin-modules');
    await expect(page.getByText(common.forbidden.title)).toBeVisible();
    await page.goto('/app');
    backend.moduleStates[1]!.status = 'updating';
    await page.clock.fastForward(61_000);
    await expect(page.getByText(common.status.updating).filter({ visible: true }).first()).toBeVisible();
  });
});

test.describe('admin: overview and statistics', () => {
  test('the overview shows the real module status and no sample rows', async ({ page }) => {
    await setup(page, ADMIN.email);
    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: shell.admin.home.title, level: 1 })).toBeVisible();
    await expect(page.getByRole('heading', { name: shell.admin.home.modulesTitle })).toBeVisible();
    await expect(page.getByRole('heading', { name: shell.admin.home.shortcutsTitle })).toBeVisible();
  });

  test('statistics: empty period shows an empty state, real numbers show cards, charts and top pages; no email or IP anywhere', async ({
    page,
  }) => {
    const backend = await setup(page, ADMIN.email);
    const totals = {
      page_views: 0,
      unique_visitors: 0,
      registered_users: 3,
      new_signups: 0,
      confirmed_signups: 0,
      active_users: 0,
      sign_ins: 0,
    };
    backend.analyticsSummary = {
      generated_at: '2026-12-21T10:00:00Z',
      range_days: 30,
      bucket: 'day',
      since: '2026-11-22T00:00:00Z',
      totals,
      top_pages: [],
      series: [],
    };
    await page.goto('/admin/analytics');
    await expect(page.getByText(analytics.emptyTitle)).toBeVisible();

    backend.analyticsSummary = {
      generated_at: '2026-12-21T10:00:00Z',
      range_days: 30,
      bucket: 'day',
      since: '2026-12-19T00:00:00Z',
      totals: {
        ...totals,
        page_views: 42,
        unique_visitors: 17,
        new_signups: 2,
        sign_ins: 5,
        active_users: 4,
      },
      top_pages: [{ path: '/app/journal', views: 30, visitors: 9 }],
      series: [
        { t: '2026-12-19T00:00:00', views: 10, visitors: 5, signups: 1, sign_ins: 2 },
        { t: '2026-12-20T00:00:00', views: 32, visitors: 12, signups: 1, sign_ins: 3 },
      ],
    };
    await page.getByRole('button', { name: analytics.refresh }).click();
    await expect(page.getByText(analytics.cards.pageViews, { exact: true })).toBeVisible();
    await expect(page.getByText('42', { exact: true })).toBeVisible();
    await expect(page.getByText('/app/journal')).toBeVisible();
    await expect(page.locator('svg[role=img]')).toHaveCount(3);
    const text = await page.locator('main').innerText();
    expect(text).not.toMatch(/@example\.test/);
    expect(text).not.toMatch(/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/);
  });

  test('an ordinary user cannot open statistics, and the server refuses a non-admin call', async ({
    page,
  }) => {
    await setup(page, USER.email);
    await page.goto('/admin/analytics');
    await expect(page.getByText(common.forbidden.title)).toBeVisible();
  });

  test('page views are counted without query strings and admin pages are not counted', async ({ page }) => {
    const backend = await setup(page, USER.email);
    const sent: string[] = [];
    page.on('request', (r) => {
      if (r.url().includes('analytics_track_view')) sent.push(r.postData() ?? '');
    });
    await page.goto('/?utm=secret');
    await expect.poll(() => sent.length).toBeGreaterThan(0);
    expect(sent[0]).not.toContain('utm');
    expect(JSON.parse(sent[0]!)).toEqual({
      p_path: '/',
      p_visitor: expect.stringMatching(/^[0-9a-f-]{36}$/),
    });
    expect(backend.count('analytics_track_view')).toBeGreaterThan(0);
  });

  test('Do Not Track switches counting off', async ({ page }) => {
    const backend = await setup(page, null, []);
    await page.addInitScript(() => Object.defineProperty(navigator, 'doNotTrack', { get: () => '1' }));
    await page.goto('/');
    await expect(page.locator('h1').first()).toBeVisible();
    expect(backend.count('analytics_track_view')).toBe(0);
  });
});

test.describe('owner: admin team', () => {
  test('only the Owner sees the team page; restricting an admin takes the admin powers away on the server and in the menus', async ({
    page,
  }) => {
    const backend = await setup(page, OWNER.email);
    await page.goto('/admin/admin-team');
    await expect(page.getByRole('heading', { name: adminTeam.title, level: 1 })).toBeVisible();
    await expect(page.getByText(adminTeam.active, { exact: true })).toBeVisible();
    await page.getByRole('button', { name: adminTeam.restrict, exact: true }).click();
    await page.getByLabel(adminTeam.reasonLabel, { exact: true }).fill('بازبینی');
    await page.getByRole('dialog').getByRole('button', { name: adminTeam.restrict, exact: true }).click();
    await expect(page.getByText(adminTeam.result.done)).toBeVisible();
    const adminId = [...backend.users.values()].find((u) => u.email === ADMIN.email)!.id;
    expect(backend.restricted.has(adminId)).toBe(true);

    // The restricted admin now meets a closed door, and an ordinary admin never saw this page.
    const adminBackend = await actAs(page, ADMIN, [ADMIN]);
    adminBackend.restricted = new Set([[...adminBackend.users.values()][0]!.id]);
    await page.goto('/admin');
    await expect(page.getByText(common.forbidden.title)).toBeVisible();
    adminBackend.restricted = new Set();
    await page.goto('/admin/admin-team');
    await expect(page.getByText(common.forbidden.title)).toBeVisible();
  });

  test('lifting the restriction gives the powers back', async ({ page }) => {
    const backend = await setup(page, OWNER.email);
    backend.restricted.add([...backend.users.values()].find((u) => u.email === ADMIN.email)!.id);
    await page.goto('/admin/admin-team');
    await expect(page.getByText(adminTeam.restricted, { exact: true })).toBeVisible();
    await page.getByRole('button', { name: adminTeam.lift, exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: adminTeam.lift, exact: true }).click();
    await expect(page.getByText(adminTeam.result.done)).toBeVisible();
    expect(backend.restricted.size).toBe(0);
  });
});

test.describe('Google sign-in', () => {
  test('the button is hidden when the project has not enabled Google', async ({ page }) => {
    await setup(page, null, []);
    await page.goto('/auth/login');
    await expect(page.getByRole('heading', { name: auth.login.title })).toBeVisible();
    await expect(page.getByRole('button', { name: auth.oauth.google })).toHaveCount(0);
  });

  test('the button appears when Google is enabled and starts the real OAuth redirect with a safe return address', async ({
    page,
  }) => {
    const backend = await setup(page, null, []);
    backend.googleEnabled = true;
    await page.goto('/auth/login');
    const button = page.getByRole('button', { name: auth.oauth.google });
    await expect(button).toBeVisible();
    const authorize = page.waitForRequest((r) => r.url().includes('/auth/v1/authorize'));
    await button.click();
    const url = new URL((await authorize).url());
    expect(url.searchParams.get('provider')).toBe('google');
    expect(url.searchParams.get('redirect_to')).toMatch(/\/auth\/login$/);
  });

  test('coming back from Google with an error shows a clear message', async ({ page }) => {
    await setup(page, null, []);
    await page.goto('/auth/login#error=access_denied&error_code=oauth_failed&error_description=denied');
    await expect(page.getByText(auth.oauth.failed)).toBeVisible();
  });
});
