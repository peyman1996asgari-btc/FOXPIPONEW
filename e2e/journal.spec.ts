import { existsSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { mockSupabase } from './support/mockSupabase';
import type { MockBackend } from './support/mockSupabase';

// The module must stay removable (architecture 18): without its folder these tests are skipped.
const LOCALE = 'src/modules/journal/locales/fa.json';
const journal = existsSync(LOCALE) ? JSON.parse(readFileSync(LOCALE, 'utf8')) : null;
const common = JSON.parse(readFileSync('src/core/i18n/locales/fa.json', 'utf8'));
test.skip(!journal, 'the journal module is not installed');

const PASSWORD = 'long-enough-password';
const A = { email: 'a@example.test', password: PASSWORD };
const B = { email: 'b@example.test', password: PASSWORD };

async function setup(page: Page, who: typeof A, status = 'enabled'): Promise<MockBackend> {
  const backend = await mockSupabase(page, [A, B], who.email);
  backend.moduleStates = [{ module_id: 'journal', status, message: null, eta: null }];
  return backend;
}

const seed = (backend: MockBackend, email: string, title: string, n = 1) =>
  backend.journal.push({
    id: `30000000-0000-4000-8000-${String(900 + n).padStart(12, '0')}`,
    user_id: backend.users.get(email)!.id,
    title,
    body: 'body',
    created_at: `2026-12-2${n}T10:00:00Z`,
    updated_at: `2026-12-2${n}T10:00:00Z`,
  });

const noSidewaysScroll = (page: Page) =>
  expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    .toBe(true);

test('create, edit and delete an entry, on every size', async ({ page }) => {
  const backend = await setup(page, A);
  await page.goto('/app/journal');
  await expect(page.getByText(journal.list.emptyTitle)).toBeVisible();
  await page.getByRole('link', { name: journal.new, exact: true }).click();

  await page.getByRole('button', { name: journal.form.save }).click();
  await expect(page.getByText(journal.validation.titleRequired)).toBeVisible();
  expect(backend.count('POST /rest/v1/journal_entries')).toBe(0);

  await page.getByLabel(journal.fields.title).fill('EURUSD ' + 'long'.repeat(40));
  await page.getByLabel(journal.fields.body).fill('خط اول\nsecond line');
  await noSidewaysScroll(page);
  await page.getByRole('button', { name: journal.form.save }).click();
  await expect(page.getByText(journal.notice.saved)).toBeVisible();
  await noSidewaysScroll(page);
  await expect.poll(() => backend.alerts.length).toBe(1);
  expect(backend.alerts[0]).toMatchObject({ module_id: 'journal', message_key: 'journal:alerts.created' });

  await page.getByRole('link', { name: /^EURUSD/ }).click();
  await page.getByLabel(journal.fields.title).fill('edited title');
  await page.getByRole('button', { name: journal.form.save }).click();
  await expect(page.getByRole('link', { name: 'edited title' })).toBeVisible();

  await page.getByRole('link', { name: 'edited title' }).click();
  await page.getByRole('button', { name: journal.form.delete }).click();
  await page.getByRole('button', { name: journal.confirm.yes }).click();
  await expect(page.getByText(journal.notice.deleted)).toBeVisible();
  expect(backend.journal).toHaveLength(0);
  expect(backend.alerts).toHaveLength(1);
});

test('the dashboard shows the three newest entries', async ({ page }) => {
  const backend = await setup(page, A);
  for (const n of [1, 2, 3, 4]) seed(backend, A.email, `entry ${n}`, n);
  await page.goto('/app');
  await expect(page.getByText(journal.widget.title)).toBeVisible();
  await expect(page.getByRole('link', { name: 'entry 4' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'entry 2' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'entry 1' })).toHaveCount(0);
  await noSidewaysScroll(page);
});

test('user B sees nothing of user A', async ({ page }) => {
  const backend = await setup(page, B);
  seed(backend, A.email, 'private note of A');
  await page.goto('/app/journal');
  await expect(page.getByText(journal.list.emptyTitle)).toBeVisible();
  await page.goto(`/app/journal/${String(backend.journal[0]!.id)}`);
  await expect(page.getByText(journal.form.missingTitle)).toBeVisible();
  await expect(page.getByText('private note of A')).toHaveCount(0);
});

test('a closed module is not shown to an ordinary user', async ({ page }) => {
  const backend = await setup(page, A, 'disabled');
  await page.goto('/app/journal');
  await expect(page.getByText(common.moduleStatus.disabled.title).first()).toBeVisible();
  expect(backend.count('/rest/v1/journal_entries')).toBe(0);
});

test('a failed save keeps the text and says why', async ({ page }) => {
  const backend = await setup(page, A);
  await page.goto('/app/journal/new');
  await page.getByLabel(journal.fields.title).fill('keep me');
  backend.failNext('POST /rest/v1/journal_entries', 'abort');
  await page.getByRole('button', { name: journal.form.save }).click();
  await expect(page.getByText(common.errors.NETWORK)).toBeVisible();
  await expect(page.getByLabel(journal.fields.title)).toHaveValue('keep me');
});

test('while updating, a user gets the status page and a placeholder card', async ({ page }) => {
  const backend = await setup(page, A, 'updating');
  await page.goto('/app/journal');
  await expect(
    page.getByText(common.moduleStatus.updating.title).filter({ visible: true }).first(),
  ).toBeVisible();
  await page.goto('/app');
  await expect(page.getByText(common.status.updating).filter({ visible: true }).first()).toBeVisible();
  expect(backend.count('/rest/v1/journal_entries')).toBe(0);
});

test('an admin can try the closed module with a preview banner', async ({ page }) => {
  const admin = { email: 'admin@example.test', password: PASSWORD, roles: ['admin' as const] };
  const backend = await mockSupabase(page, [admin], admin.email);
  backend.moduleStates = [{ module_id: 'journal', status: 'disabled', message: null, eta: null }];
  await page.goto('/app/journal/new');
  await expect(page.getByRole('note')).toBeVisible();
  await page.getByLabel(journal.fields.title).fill('preview entry');
  await page.getByRole('button', { name: journal.form.save }).click();
  await expect(page.getByRole('link', { name: 'preview entry' })).toBeVisible();
});
