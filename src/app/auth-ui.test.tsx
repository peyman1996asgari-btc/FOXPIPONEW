import { MemoryRouter } from 'react-router';
import { describe, expect, test } from 'vitest';
import { createI18n } from '@/core/i18n/init';
import { writeSession } from '@/core/session/store';
import type { SessionState } from '@/core/session/store';
import shellFa from '@/shells/locales/fa.json';
import authFa from '@/modules/auth/locales/fa.json';
import commonFa from '@/core/i18n/locales/fa.json';
import { AppProviders } from './providers';
import { appResources } from './resources';
import { AppRoutes } from './router';
import { renderAsync } from './testUtils';

const render = (path: string) =>
  renderAsync(
    <AppProviders i18n={createI18n('fa', appResources)}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </AppProviders>,
  );

const as = {
  loading: { status: 'loading' } as SessionState,
  anonymous: { status: 'anonymous' } as SessionState,
  user: { status: 'authenticated', user: { id: 'u', email: 'u@example.test' }, roles: [] } as SessionState,
  admin: {
    status: 'authenticated',
    user: { id: 'a', email: 'a@example.test' },
    roles: ['admin'],
  } as SessionState,
};

describe('guards on the shells (architecture 9.4: session, then role)', () => {
  test('while the session loads, /app shows only the splash', async () => {
    writeSession(as.loading);
    const html = await render('/app');
    expect(html).toContain('aria-busy="true"');
    expect(html).not.toContain(shellFa.app.skip);
  });

  test('a signed-out person gets nothing of /app or /admin (they are sent to login)', async () => {
    writeSession(as.anonymous);
    for (const path of ['/app', '/admin', '/app/journal']) {
      const html = await render(path);
      expect(html, path).not.toContain(shellFa.app.skip);
      expect(html, path).not.toContain(shellFa.app.home.title);
    }
  });

  test('an ordinary person on /admin sees "no access", not the admin shell', async () => {
    writeSession(as.user);
    const html = await render('/admin');
    expect(html).toContain(commonFa.forbidden.title);
    expect(html).not.toContain(shellFa.admin.menuItems.overview);
  });

  test('an admin gets the admin shell', async () => {
    writeSession(as.admin);
    expect(await render('/admin')).toContain(shellFa.admin.menuItems.overview);
  });
});

describe('auth pages', () => {
  test('login, register, verify, forgot render with the module texts and stay in the auth shell', async () => {
    writeSession(as.anonymous);
    const login = await render('/auth/login');
    expect(login).toContain(authFa.login.title);
    expect(login).toContain(authFa.fields.email);
    expect(login).toContain(authFa.fields.password);
    expect(login).toContain('type="password"');
    expect(login).toContain('autoComplete="current-password"');
    expect(await render('/auth/register')).toContain(authFa.fields.confirm);
    expect(await render('/auth/verify-email')).toContain(authFa.verify.title);
    expect(await render('/auth/forgot-password')).toContain(authFa.forgot.title);
  });

  test('a signed-in person on login or register is sent on, not shown the form', async () => {
    writeSession(as.user);
    expect(await render('/auth/login')).not.toContain('<form');
    expect(await render('/auth/register')).not.toContain('<form');
  });

  test('reset-password without a recovery link goes back to forgot-password (no form)', async () => {
    writeSession(as.anonymous);
    expect(await render('/auth/reset-password')).not.toContain('<form');
  });

  test('the sign-out button shows only while signed in', async () => {
    writeSession(as.user);
    expect(await render('/app')).toContain(authFa.signOut);
    writeSession(as.anonymous);
    expect(await render('/auth/login')).not.toContain(authFa.signOut);
  });
});

describe('password fields', () => {
  test('every password field has its own show button, hidden by default', async () => {
    writeSession(as.anonymous);
    const login = await render('/auth/login');
    expect(login.match(/aria-pressed="false"/g)?.length).toBe(1);
    expect(login).toContain(authFa.password.show);
    expect(login).toContain('type="password"');
    const register = await render('/auth/register');
    expect(register.match(/aria-pressed="false"/g)?.length).toBe(2);
    expect(register).toContain('type="password"');
  });
});
