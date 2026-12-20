import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { mockSupabase } from './support/mockSupabase';

// index.html decides which themes exist: data-themes="dark" (dark only) or "dark,light".
const LIGHT_ENABLED = /<html[^>]*data-themes="dark,light"/.test(readFileSync('index.html', 'utf8'));

const routes = ['/', '/auth/login', '/app', '/admin'] as const;
const locales = ['fa', 'en'] as const;

const USER = { email: 'user@example.test', password: 'long-enough-password' };
const ADMIN = { email: 'admin@example.test', password: 'long-enough-password', roles: ['admin' as const] };

/** /app needs a signed-in person and /admin an admin; the other pages are public. */
async function prepare(page: Page, route: string) {
  const who = route.startsWith('/admin') ? ADMIN : route.startsWith('/app') ? USER : null;
  await mockSupabase(page, [USER, ADMIN], who?.email);
}

async function expectNoHorizontalScroll(page: Page) {
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  expect(fits).toBe(true);
}

for (const locale of locales) {
  for (const route of routes) {
    test(`${route} in ${locale} (dark) fits the viewport`, async ({ page }, testInfo) => {
      await prepare(page, route);
      await page.addInitScript((l) => window.localStorage.setItem('locale.foxpipo', l), locale);
      await page.goto(route);
      await expect(page.locator('h1').first()).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('dir', locale === 'fa' ? 'rtl' : 'ltr');
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      await expectNoHorizontalScroll(page);
      await page.screenshot({ path: testInfo.outputPath(`${locale}-dark.png`), fullPage: true });
    });
  }
}

for (const route of ['/', '/auth/login', '/app'] as const) {
  if (LIGHT_ENABLED) {
    test(`${route} in light theme fits the viewport`, async ({ page }, testInfo) => {
      await prepare(page, route);
      await page.addInitScript(() => window.localStorage.setItem('theme.foxpipo', 'light'));
      await page.goto(route);
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
      await expect(page.locator('h1').first()).toBeVisible();
      await expectNoHorizontalScroll(page);
      await page.screenshot({ path: testInfo.outputPath('fa-light.png'), fullPage: true });
    });
  } else {
    test(`${route} stays dark even if the light theme was saved earlier`, async ({ page }) => {
      await prepare(page, route);
      await page.addInitScript(() => window.localStorage.setItem('theme.foxpipo', 'light'));
      await page.goto(route);
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      await expect(page.locator('h1').first()).toBeVisible();
      await expectNoHorizontalScroll(page);
    });
  }
}

test('public menu sheet opens and closes with Escape below 1024px', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) >= 1024, 'the hamburger menu exists only below 1024px');
  await page.goto('/');
  await page.getByRole('button', { name: 'باز کردن منو' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('language switch changes direction and text', async ({ page }) => {
  await page.goto('/');
  const width = page.viewportSize()?.width ?? 0;
  if (width < 1024) await page.getByRole('button', { name: 'باز کردن منو' }).click();
  await page.getByRole('button', { name: 'تغییر زبان به انگلیسی' }).first().click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

if (LIGHT_ENABLED) {
  test('the chosen theme survives a reload and is already on screen at the first frame', async ({ page }) => {
    await page.addInitScript(() => {
      requestAnimationFrame(() => {
        (window as unknown as { __firstFrameTheme: string }).__firstFrameTheme =
          document.documentElement.getAttribute('data-theme') ?? '';
      });
    });
    await page.goto('/');
    const width = page.viewportSize()?.width ?? 0;
    if (width < 1024) await page.getByRole('button', { name: 'باز کردن منو' }).click();
    await page.getByRole('button', { name: 'تغییر به تم روشن' }).first().click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    const first = await page.evaluate(
      () => (window as unknown as { __firstFrameTheme: string }).__firstFrameTheme,
    );
    expect(first).toBe('light');
  });
} else {
  test('with only the dark theme there is no theme button, and a saved light is ignored at the first frame', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem('theme.foxpipo', 'light');
      requestAnimationFrame(() => {
        (window as unknown as { __firstFrameTheme: string }).__firstFrameTheme =
          document.documentElement.getAttribute('data-theme') ?? '';
      });
    });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.getByRole('button', { name: 'تغییر به تم روشن' })).toHaveCount(0);
    const first = await page.evaluate(
      () => (window as unknown as { __firstFrameTheme: string }).__firstFrameTheme,
    );
    expect(first).toBe('dark');
  });
}

test('the chosen language survives a reload', async ({ page }) => {
  await page.goto('/');
  const width = page.viewportSize()?.width ?? 0;
  if (width < 1024) await page.getByRole('button', { name: 'باز کردن منو' }).click();
  await page.getByRole('button', { name: 'تغییر زبان به انگلیسی' }).first().click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
});
