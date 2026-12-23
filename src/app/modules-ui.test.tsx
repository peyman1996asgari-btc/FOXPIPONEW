import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, test, vi } from 'vitest';
import commonFa from '@/core/i18n/locales/fa.json';
import type { Role } from '@/contracts/roles';
import { createI18n } from '@/core/i18n/init';
import { moduleStateStore } from '@/core/modules';
import { RegistryProvider } from '@/core/modules/context';
import type { ModuleRegistry } from '@/core/modules/registry';
import { fixtureModule, registryOf } from '@/core/modules/testFixtures';
import type { ModuleStatus } from '@/core/modules/types';
import { resetSessionForTests, writeSession } from '@/core/session/store';
import { AppProviders } from './providers';
import { appResources } from './resources';
import { AppRoutes } from './router';
import { renderAsync } from './testUtils';

// The status page and menu labels are translated from the fixture module's own namespace.
const resources = {
  fa: { ...appResources.fa, alpha: { name: 'آلفا', menu: 'آلفا' } },
  en: { ...appResources.en, alpha: { name: 'Alpha', menu: 'Alpha' } },
};

function setStatus(status: ModuleStatus, extra: { message?: { fa: string; en: string }; eta?: string } = {}) {
  moduleStateStore.set({ moduleId: 'alpha', status, message: extra.message ?? null, eta: extra.eta ?? null });
}

function asRoles(roles: Role[]) {
  writeSession({
    status: 'authenticated',
    user: { id: 'u1', email: 'u@example.test' },
    roles: roles as ('admin' | 'owner')[],
  });
}

const commonFaDisabledTitle = commonFa.moduleStatus.disabled.title;

const registry: ModuleRegistry = registryOf(fixtureModule('alpha'));

function render(path: string, locale: 'fa' | 'en' = 'fa'): Promise<string> {
  const i18n = createI18n(locale, resources);
  return renderAsync(
    <AppProviders i18n={i18n}>
      <RegistryProvider registry={registry}>
        <MemoryRouter initialEntries={[path]}>
          <AppRoutes />
        </MemoryRouter>
      </RegistryProvider>
    </AppProviders>,
  );
}

afterEach(() => {
  moduleStateStore.clear();
  moduleStateStore.setLoader(null);
  resetSessionForTests();
});

describe('before the first load of module_state', () => {
  test('a feature module shows a skeleton, not a wrong "disabled" page', async () => {
    moduleStateStore.setLoader(() => new Promise(() => undefined));
    const html = await render('/app/alpha');
    expect(html).not.toContain('fixture-page');
    expect(html).not.toContain(commonFaDisabledTitle);
  });

  test('after a failed first load the manifest default applies (fail closed)', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    moduleStateStore.setLoader(() => Promise.reject(new Error('offline')));
    await moduleStateStore.refresh();
    const html = await render('/app/alpha');
    expect(html).not.toContain('fixture-page');
    expect(html).toContain(commonFaDisabledTitle);
  });
});

describe('route behaviour per status (table 9.1)', () => {
  test('enabled: the person gets the module page, no banner', async () => {
    setStatus('enabled');
    const html = await render('/app/alpha');
    expect(html).toContain('fixture-page');
    expect(html).not.toContain('role="note"');
  });

  test('disabled: the person gets the status page, not the module and never a 404', async () => {
    setStatus('disabled');
    const html = await render('/app/alpha');
    expect(html).not.toContain('fixture-page');
    expect(html).toContain('فعلاً غیرفعال');
    expect(html).toContain('آلفا');
    expect(html).not.toContain('role="alert"');
  });

  test('updating: status page with the recheck button', async () => {
    setStatus('updating');
    const html = await render('/app/alpha');
    expect(html).not.toContain('fixture-page');
    expect(html).toContain('در حال به‌روزرسانی');
    expect(html).toContain('بررسی دوباره');
  });

  test('the admin message replaces the default text and is shown as plain text', async () => {
    setStatus('updating', { message: { fa: 'تا فردا <b>برمی‌گردد</b>', en: 'Back tomorrow' } });
    const html = await render('/app/alpha');
    expect(html).toContain('تا فردا &lt;b&gt;برمی‌گردد&lt;/b&gt;');
    expect(html).not.toContain('<b>برمی‌گردد');
  });

  test('a message is cut to 280 characters', async () => {
    setStatus('updating', { message: { fa: 'ا'.repeat(400), en: 'a' } });
    const html = await render('/app/alpha');
    expect(html).toContain('ا'.repeat(280));
    expect(html).not.toContain('ا'.repeat(281));
  });

  test('the estimated end is shown when set, with Latin digits', async () => {
    setStatus('updating', { eta: '2026-12-20T10:30:00Z' });
    const html = await render('/app/alpha');
    expect(html).toContain('زمان تقریبی اتمام');
    expect(html).toContain('2026');
  });

  test('English text comes from the English files', async () => {
    setStatus('disabled');
    const html = await render('/app/alpha', 'en');
    expect(html).toContain('Currently disabled');
  });

  test('admin: preview of a closed module with the banner', async () => {
    asRoles(['admin']);
    for (const status of ['disabled', 'updating'] as const) {
      setStatus(status);
      const html = await render('/app/alpha');
      expect(html).toContain('fixture-page');
      expect(html).toContain('role="note"');
      expect(html).toContain('حالت پیش‌نمایش ادمین');
    }
  });

  test('changing the status in memory switches the same route', async () => {
    setStatus('disabled');
    const closed = await render('/app/alpha');
    setStatus('enabled');
    const open = await render('/app/alpha');
    expect([closed.includes('fixture-page'), open.includes('fixture-page')]).toEqual([false, true]);
  });

  test('a nested module path works', async () => {
    setStatus('enabled');
    expect(await render('/app/alpha/new')).toContain('fixture-page');
  });

  test('the admin shell route needs the admin role', async () => {
    setStatus('enabled');
    expect(await render('/admin/alpha')).toContain('دسترسی ندارید');
    asRoles(['admin']);
    expect(await render('/admin/alpha')).toContain('fixture-page');
  });

  test('an anonymous person is sent to the login page', async () => {
    setStatus('enabled');
    writeSession({ status: 'anonymous' });
    const html = await render('/app/alpha');
    expect(html).not.toContain('fixture-page');
  });

  test('while the session loads the splash shows, not the module', async () => {
    setStatus('enabled');
    writeSession({ status: 'loading' });
    const html = await render('/app/alpha');
    expect(html).not.toContain('fixture-page');
    expect(html).toContain('aria-busy="true"');
  });
});

describe('menu and widget per status in the real shell', () => {
  test('menu: enabled normal, updating with badge, disabled hidden', async () => {
    setStatus('enabled');
    const enabled = await render('/app');
    setStatus('updating');
    const updating = await render('/app');
    setStatus('disabled');
    const disabled = await render('/app');
    expect(enabled).toContain('href="/app/alpha"');
    expect(updating).toContain('href="/app/alpha"');
    expect(updating).toContain('در حال به‌روزرسانی');
    expect(disabled).not.toContain('href="/app/alpha"');
  });

  test('widget: real card, replacement card, nothing', async () => {
    setStatus('enabled');
    expect(await render('/app')).toContain('fixture-widget');
    setStatus('updating');
    const updating = await render('/app');
    expect(updating).not.toContain('fixture-widget');
    expect(updating).toContain('آلفا');
    setStatus('disabled');
    const disabled = await render('/app');
    expect(disabled).not.toContain('fixture-widget');
    expect(disabled).not.toContain('آلفا');
  });

  test('admin sees the disabled module in the menu with a badge and its real widget', async () => {
    asRoles(['admin']);
    setStatus('disabled');
    const html = await render('/app');
    expect(html).toContain('href="/app/alpha"');
    expect(html).toContain('fixture-widget');
  });
});
