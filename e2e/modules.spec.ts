import { expect, test } from '@playwright/test';
import { mockSupabase } from './support/mockSupabase';

// Every module page opens with its data, fits the viewport and throws nothing. All outside services are faked.
const A = { email: 'a@example.test', password: 'long-enough-password' };
const IDS = ['banners', 'calculator', 'journal', 'paper-trading', 'sessions', 'prices', 'articles'];
const PAGES = [
  '/app',
  ...IDS.filter((id) => id !== 'banners').map((id) => `/app/${id}`),
  '/app/articles/first',
  '/app/journal/new',
];
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
const now = '2026-12-07T10:00:00Z';

test('every module page renders without errors or sideways scrolling', async ({ page }) => {
  const backend = await mockSupabase(page, [A], A.email);
  backend.moduleStates = IDS.map((module_id) => ({ module_id, status: 'enabled', message: null, eta: null }));
  const trade = {
    symbol: 'XAUUSD',
    direction: 'buy',
    volume: 0.1,
    entry_price: 4100,
    stop_loss: 4000,
    take_profit: null,
  };
  await page.route(/rest\/v1\/paper_trades/, (r) =>
    r.fulfill({
      headers: cors,
      json: [
        {
          ...trade,
          id: 'p1',
          status: 'open',
          exit_price: null,
          pnl: null,
          close_reason: null,
          opened_at: now,
          closed_at: null,
        },
      ],
    }),
  );
  await page.route(/rest\/v1\/articles/, (r) =>
    r.fulfill({
      headers: cors,
      json: [
        {
          id: 'a1',
          slug: 'first',
          title_fa: 'نمونه',
          summary_fa: '',
          body_fa: '## تیتر\n- مورد',
          title_en: 'Sample',
          summary_en: '',
          body_en: '',
          published: true,
          created_at: now,
        },
      ],
    }),
  );
  await page.route(/xaus\.com/, (r) =>
    r.fulfill({ headers: cors, json: { spot_usd_oz: 4182.35, updated_at: new Date().toISOString() } }),
  );
  await page.route(/coinbase|binance/, (r) =>
    r.fulfill({ headers: cors, json: { data: { amount: '97350.5' } } }),
  );
  await page.route(/frankfurter/, (r) =>
    r.fulfill({ headers: cors, json: { date: '2026-12-23', rates: { USD: 1.09 } } }),
  );
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  for (const path of PAGES) {
    await page.goto(path);
    await expect(page.locator('main h1'), path).toBeVisible();
    await expect(page.locator('[aria-busy="true"]'), path).toHaveCount(0);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
  expect(errors).toEqual([]);
});
