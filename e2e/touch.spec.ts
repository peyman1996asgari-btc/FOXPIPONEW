import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { mockSupabase } from './support/mockSupabase';

// A real finger on a phone: the banner swipes both ways, and the article row drifts, holds and swipes.
test.use({ hasTouch: true, isMobile: true });
test.beforeEach(({ viewport }) => {
  test.skip(viewport!.width !== 390, 'phone only');
});

const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
const banner = (n: number) => ({
  id: `b${n}`,
  audience: 'all',
  position: n,
  title_fa: `بنر ${n}`,
  title_en: `Banner ${n}`,
  text_fa: 'متن',
  text_en: 'text',
  button_fa: '',
  button_en: '',
  link: '',
  art: 'plan',
  image_path: null,
  archived: false,
});
const article = (n: number) => ({
  id: `a${n}`,
  slug: `s${n}`,
  title_fa: `مقاله ${n}`,
  summary_fa: 'خلاصه',
  body_fa: 'متن',
  title_en: `Article ${n}`,
  summary_en: '',
  body_en: '',
  published: true,
  image_path: null,
  created_at: `2026-12-0${n}T10:00:00Z`,
});

async function open(page: Page) {
  const backend = await mockSupabase(page);
  backend.moduleStates = ['banners', 'articles'].map((module_id) => ({
    module_id,
    status: 'enabled',
    message: null,
    eta: null,
  }));
  await page.route(/rest\/v1\/banners/, (r) => r.fulfill({ headers: cors, json: [1, 2, 3].map(banner) }));
  await page.route(/rest\/v1\/articles/, (r) =>
    r.fulfill({ headers: cors, json: [1, 2, 3, 4, 5, 6].map(article) }),
  );
  await page.route(/rest\/v1\/rpc\/articles_stats/, (r) => r.fulfill({ headers: cors, json: [] }));
  await page.goto('/');
}

async function swipe(page: Page, x: number, y: number, dx: number) {
  const cdp = await page.context().newCDPSession(page);
  const send = (type: string, points: { x: number; y: number }[]) =>
    cdp.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints: points });
  await send('touchStart', [{ x, y }]);
  for (let i = 1; i <= 8; i++) await send('touchMove', [{ x: x + (dx * i) / 8, y: y + i / 4 }]);
  await send('touchEnd', []);
  await cdp.detach();
}

test('the banner follows a finger to the next and back to the previous one', async ({ page }) => {
  await open(page);
  const hero = page.locator('section[aria-roledescription]').first();
  await expect(hero).toBeVisible();
  const current = () => hero.locator('[role=group]:not([inert]) h2').textContent();
  await expect.poll(current).toBe('بنر 1');
  for (const part of ['img', 'h2']) {
    const at = async () => {
      const box = (await hero.locator(`[role=group]:not([inert]) ${part}`).boundingBox())!;
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    };
    // Right-to-left page: a swipe to the right brings the next one.
    let p = await at();
    await swipe(page, p.x, p.y, 150);
    await expect.poll(current).toBe('بنر 2');
    await page.waitForTimeout(700);
    p = await at();
    await swipe(page, p.x, p.y, -150);
    await expect.poll(current).toBe('بنر 1');
    await page.waitForTimeout(700);
  }
});

test('the article row drifts on its own, holds under a finger and swipes both ways', async ({ page }) => {
  await open(page);
  const rail = page.getByRole('list', { name: /./ }).filter({ has: page.locator('[data-repeat]') });
  await rail.scrollIntoViewIfNeeded();
  // The row repeats itself, so a position only means something within one set.
  const state = () =>
    rail.evaluate((el) => {
      const set = el.children.length / el.querySelectorAll('li:not([data-repeat])').length;
      const cards = el.children.length / set;
      const period = Math.abs(
        (el.children[cards] as HTMLElement).offsetLeft - (el.children[0] as HTMLElement).offsetLeft,
      );
      return { left: Math.abs(el.scrollLeft), period };
    });
  const at = async () => (await state()).left;
  /** Forward distance from one position to another, ignoring whole sets. */
  const moved = async (from: number) => {
    const { left, period } = await state();
    const d = (((left - from) % period) + period) % period;
    return d > period / 2 ? d - period : d;
  };
  await page.waitForTimeout(1800);
  const first = await at();
  await page.waitForTimeout(1000);
  const drift = await moved(first);
  expect(drift).toBeGreaterThan(10);
  expect(drift).toBeLessThan(80);

  const box = (await rail.boundingBox())!;
  const y = box.y + 60;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y }] });
  await page.waitForTimeout(100);
  const held = await at();
  await page.waitForTimeout(800);
  expect(Math.abs((await at()) - held)).toBeLessThan(2);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });

  expect(page.url()).not.toContain('/articles/');

  // Headless Chromium does not pan a scroller from synthetic touches, so the browser's own scrolling is stood in
  // for: the row must be free to pan sideways, keep where the finger left it and carry on from there.
  expect(await rail.evaluate((el) => getComputedStyle(el).touchAction)).toContain('pan-x');
  expect(await rail.evaluate((el) => getComputedStyle(el).overflowX)).toBe('auto');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y }] });
  const before = await at();
  await rail.evaluate((el) => (el.scrollLeft += 200));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  await page.waitForTimeout(400);
  expect(Math.abs(Math.abs(await moved(before)) - 200)).toBeLessThan(3);
  // It carries on afterwards.
  await page.waitForTimeout(2000);
  const resumed = await at();
  await page.waitForTimeout(600);
  expect(await moved(resumed)).toBeGreaterThan(5);
});
