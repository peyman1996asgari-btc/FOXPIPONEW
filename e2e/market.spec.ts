import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { econEvent, mockSupabase } from './support/mockSupabase';

const read = (file: string) => JSON.parse(readFileSync(file, 'utf8'));
const sessions = read('src/modules/sessions/locales/fa.json');
const appearance = read('src/modules/appearance/locales/fa.json');

const PASSWORD = 'long-enough-password';
const USER = { email: 'user@example.test', password: PASSWORD };
const OWNER = { email: 'owner@example.test', password: PASSWORD, roles: ['owner' as const] };

test.beforeEach(({ viewport }) => {
  test.skip(![1440, 390].includes(viewport?.width ?? 0), 'flow tests run on two sizes');
});

async function setup(page: Page, who?: string) {
  const backend = await mockSupabase(page, [USER, OWNER], who);
  backend.moduleStates = ['sessions', 'prices', 'paper-trading', 'alerts'].map((module_id) => ({
    module_id,
    status: 'enabled',
    message: null,
    eta: null,
  }));
  backend.econEvents = [
    econEvent('bq:soon', 'CPI m/m', 30),
    econEvent('bq:out', 'Nonfarm Payrolls', -10, { actual: 210, forecast: 180, unit: '', multiplier: 'thousands' }),
  ];
  return backend;
}

const noSideScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);

test('the calendar explains a release, and the clock design is chosen behind the gear', async ({ page }) => {
  await setup(page, USER.email);
  await page.goto('/app/sessions');
  await expect(page.getByRole('heading', { name: sessions.news.title })).toBeVisible();
  await noSideScroll(page);

  await page.getByRole('button', { name: /CPI m\/m/ }).last().click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText(sessions.news.kb.cpi.what)).toBeVisible();
  await expect(dialog.getByText('0.3%')).toBeVisible();
  await dialog.getByRole('button', { name: 'بستن' }).click();

  await page.getByRole('button', { name: sessions.quickSettings }).click();
  await page.getByRole('dialog').getByLabel(sessions.clockDesign).selectOption('radar');
  await page.getByRole('dialog').getByRole('button', { name: 'بستن' }).click();
  await expect(page.locator('[data-design="radar"]')).toBeVisible();
  await page.reload();
  await expect(page.locator('[data-design="radar"]')).toBeVisible();
});

test('the home pages show the market board, with less for visitors', async ({ page }) => {
  await setup(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: sessions.board.title })).toBeVisible();
  await expect(page.getByRole('link', { name: sessions.board.more })).toHaveCount(0);
  await noSideScroll(page);
});

test('a member sees open markets and important news on the dashboard', async ({ page }) => {
  await setup(page, USER.email);
  await page.goto('/app');
  await expect(page.getByRole('heading', { name: sessions.board.title })).toBeVisible();
  await expect(page.getByRole('link', { name: sessions.board.more })).toBeVisible();
  await noSideScroll(page);
});

test('the owner adds a social link and it reaches the footer', async ({ page }) => {
  const backend = await setup(page, OWNER.email);
  await page.goto('/admin/appearance');
  const group = page.getByRole('group', { name: appearance.social.telegram });
  await group.getByLabel(appearance.social.address).fill('https://t.me/foxpipo');
  await group.getByText(appearance.social.show).click();
  await page.getByRole('button', { name: appearance.social.save }).click();
  await expect.poll(() => backend.social[0]).toMatchObject({ url: 'https://t.me/foxpipo', visible: true });
  await page.goto('/');
  await expect(page.locator('a[href="https://t.me/foxpipo"]')).toBeVisible();
});

test('the admin saves the home page choices and corrects a release', async ({ page }) => {
  const backend = await setup(page, OWNER.email);
  await page.goto('/admin/appearance');
  await page.getByRole('group', { name: appearance.home.tools.calculator }).getByLabel(appearance.home.name_fa).fill('حجم‌سنج');
  await page.getByRole('button', { name: appearance.save, exact: true }).click();
  await expect(page.getByText(appearance.saved)).toBeVisible();
  expect((backend.siteSettings.config as { tools: unknown }).tools).toMatchObject({ calculator: { fa: 'حجم‌سنج' } });

  await page.goto('/admin/sessions');
  await expect(page.getByRole('heading', { name: sessions.admin.title, level: 1 })).toBeVisible();
  const row = page.getByRole('listitem').filter({ hasText: 'CPI m/m' });
  await row.getByRole('button', { name: sessions.admin.hide }).click();
  await expect.poll(() => backend.econEvents[0]!.hidden).toBe(true);
  await noSideScroll(page);
});
