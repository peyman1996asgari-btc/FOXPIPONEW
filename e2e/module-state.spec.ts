import { expect, test } from '@playwright/test';
import { mockSupabase } from './support/mockSupabase';

const USER = { email: 'user@example.test', password: 'long-enough-password' };

// Network behaviour of the module-state loader (architecture 9.4), measured in a real browser with a controlled clock.
test.beforeEach(({ viewport }) => {
  test.skip(![1440, 390].includes(viewport?.width ?? 0), 'flow tests run on two sizes');
});

test.describe('module_state loader', () => {
  test('loads once at start, reads only public columns and needs no sign-in', async ({ page }) => {
    const backend = await mockSupabase(page, []);
    await page.goto('/');
    await expect.poll(() => backend.count('GET /rest/v1/module_state')).toBeGreaterThanOrEqual(1);
    expect(backend.moduleStateQueries[0]).toContain('select=module_id%2Cstatus%2Cmessage%2Ceta');
    expect(backend.count('GET /rest/v1/user_roles')).toBe(0);
  });

  test('asks again after 60 seconds while the page is visible', async ({ page }) => {
    await page.clock.install();
    const backend = await mockSupabase(page, [USER], USER.email);
    await page.goto('/app');
    await expect.poll(() => backend.count('GET /rest/v1/module_state')).toBe(1);

    await page.clock.fastForward(59_000);
    expect(backend.count('GET /rest/v1/module_state')).toBe(1);
    await page.clock.fastForward(2_000);
    await expect.poll(() => backend.count('GET /rest/v1/module_state')).toBe(2);
  });

  test('a failing server does not break the page', async ({ page }) => {
    const backend = await mockSupabase(page, [USER], USER.email);
    backend.failNext('GET /rest/v1/module_state', { status: 500, body: { message: 'boom' } });
    await page.goto('/app');
    await expect(page.locator('h1').first()).toBeVisible();
    expect(backend.count('GET /rest/v1/module_state')).toBeGreaterThanOrEqual(1);
  });
});
