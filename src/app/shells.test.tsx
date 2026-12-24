import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { expect, test } from 'vitest';
import { writeSession } from '@/core/session/store';
import { createI18n } from '@/core/i18n/init';
import type { Locale } from '@/core/i18n/init';
import shellEn from '@/shells/locales/en.json';
import sessionsFa from '@/modules/sessions/locales/fa.json';
import shellFa from '@/shells/locales/fa.json';
import { AppProviders } from './providers';
import { appResources } from './resources';
import { AppRoutes } from './router';
import { renderAsync } from './testUtils';

function render(path: string, locale: Locale = 'fa'): string {
  const i18n = createI18n(locale, appResources);
  return renderToString(
    <AppProviders i18n={i18n}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </AppProviders>,
  );
}

const countH1 = (html: string) => (html.match(/<h1[\s>]/g) ?? []).length;
const leakedKey = />(public|auth|app|admin|actions|status|states|theme|language)\.[\w.]+</;

test('public home page has the specified sections in both languages', () => {
  for (const [locale, texts] of [
    ['fa', shellFa],
    ['en', shellEn],
  ] as const) {
    const html = render('/', locale);
    expect(countH1(html)).toBe(1);
    expect(html).toContain(texts.public.hero.title);
    for (const id of ['principles', 'features', 'preview', 'how']) expect(html).toContain(`id="${id}"`);
    expect(html).toContain(texts.public.footer.notice);
    expect(html).not.toMatch(leakedKey);
  }
});

test('header uses the logomotion lockup and the footer the static lockup', () => {
  const html = render('/');
  expect(html.match(/aria-label="FOXPIPO"/g)?.length).toBeGreaterThanOrEqual(2);
  expect(html).toContain('FOX');
  expect(html).toContain('PIPO');
});

test('public pages never promise profit', () => {
  const text = JSON.stringify(shellFa.public) + JSON.stringify(shellEn.public);
  expect(text).not.toMatch(/guarantee|تضمین سود/i);
});

test('unknown public path shows the not-found page inside the public shell', () => {
  const html = render('/nothing-here');
  expect(html).toContain(shellFa.public.notFound.title);
  expect(html).toContain('<footer');
});

test('auth, app and admin shells render their frames', async () => {
  writeSession({ status: 'anonymous' });
  const auth = await renderAsync(
    <AppProviders i18n={createI18n('fa', appResources)}>
      <MemoryRouter initialEntries={['/auth/login']}>
        <AppRoutes />
      </MemoryRouter>
    </AppProviders>,
  );
  expect(auth).toContain(shellFa.auth.brandTitle);
  expect(auth).toContain('<form');
  expect(countH1(auth)).toBe(1);
  writeSession({ status: 'authenticated', user: { id: 'u0', email: 'u@example.test' }, roles: [] });

  const app = render('/app');
  expect(countH1(app)).toBe(1);
  expect(app).toContain(shellFa.app.home.title);
  expect(app).toContain(shellFa.app.menuItems.home);

  writeSession({ status: 'authenticated', user: { id: 'u1', email: 'a@example.test' }, roles: ['admin'] });
  const admin = render('/admin');
  expect(countH1(admin)).toBe(1);
  expect(admin).toContain(shellFa.admin.menuItems.overview);
  expect(admin).toContain(sessionsFa.name);
  expect(admin).toContain(shellFa.admin.home.shortcutsTitle);

  for (const html of [auth, app, admin]) expect(html).not.toMatch(leakedKey);
});

test('module routes that do not exist yet show the coming-soon state', () => {
  expect(render('/app/sessions')).toContain(shellFa.app.comingSoon.text);
  writeSession({ status: 'authenticated', user: { id: 'u1', email: 'a@example.test' }, roles: ['admin'] });
  expect(render('/admin/users')).toContain(shellFa.admin.comingSoon.text);
});

test('English renders left-to-right text from the English files', () => {
  const html = render('/app', 'en');
  expect(html).toContain(shellEn.app.home.title);
  expect(html).not.toContain(shellFa.app.home.title);
});
