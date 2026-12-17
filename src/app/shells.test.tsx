import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { expect, test } from 'vitest';
import { createI18n } from '@/core/i18n/init';
import type { Locale } from '@/core/i18n/init';
import shellEn from '@/shells/locales/en.json';
import shellFa from '@/shells/locales/fa.json';
import { AppProviders } from './providers';
import { shellResources } from './resources';
import { AppRoutes } from './router';

function render(path: string, locale: Locale = 'fa'): string {
  const i18n = createI18n(locale, shellResources);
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

test('auth, app and admin shells render their placeholders', () => {
  const auth = render('/auth/login');
  expect(auth).toContain(shellFa.auth.placeholderTitle);
  expect(countH1(auth)).toBe(1);

  const app = render('/app');
  expect(countH1(app)).toBe(1);
  expect(app).toContain(shellFa.app.home.title);
  expect(app).toContain(shellFa.app.menuItems.journal);

  const admin = render('/admin');
  expect(countH1(admin)).toBe(1);
  expect(admin).toContain(shellFa.admin.menuItems.modules);
  expect(admin).toContain(shellFa.admin.modules.journal);

  for (const html of [auth, app, admin]) expect(html).not.toMatch(leakedKey);
});

test('module routes that do not exist yet show the coming-soon state', () => {
  expect(render('/app/journal')).toContain(shellFa.app.comingSoon.text);
  expect(render('/admin/users')).toContain(shellFa.admin.comingSoon.text);
});

test('English renders left-to-right text from the English files', () => {
  const html = render('/app', 'en');
  expect(html).toContain(shellEn.app.home.title);
  expect(html).not.toContain(shellFa.app.home.title);
});
