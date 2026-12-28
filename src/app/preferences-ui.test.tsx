import { MemoryRouter } from 'react-router';
import { expect, test } from 'vitest';
import { writeSession } from '@/core/session/store';
import { createI18n } from '@/core/i18n/init';
import { AppProviders } from './providers';
import { appResources } from './resources';
import { AppRoutes } from './router';
import { renderAsync } from './testUtils';

async function render(path: string, locale: 'fa' | 'en') {
  // /auth pages need a signed-out person, /admin needs an admin; the others work for an ordinary person.
  if (path.startsWith('/auth')) writeSession({ status: 'anonymous' });
  else if (path.startsWith('/admin'))
    writeSession({ status: 'authenticated', user: { id: 'a', email: 'a@example.test' }, roles: ['admin'] });
  else writeSession({ status: 'authenticated', user: { id: 'u', email: 'u@example.test' }, roles: [] });
  return renderAsync(
    <AppProviders i18n={createI18n(locale, appResources)}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </AppProviders>,
  );
}

test('the public and sign-in pages show the language and theme buttons; inside the app they live in Settings', async () => {
  for (const path of ['/', '/auth/login']) {
    const html = await render(path, 'fa');
    expect(html, path).toContain('تغییر زبان به انگلیسی');
    expect(html, path).toContain('تغییر به تم روشن');
  }
  for (const path of ['/app', '/admin'])
    expect(await render(path, 'fa'), path).not.toContain('تغییر به تم روشن');
  const settings = await render('/app/settings', 'fa');
  expect(settings).toContain('زبان سایت');
  expect(settings).toContain('رنگ‌بندی');
});

test('switching the language changes every text, not just the direction', async () => {
  for (const path of ['/', '/auth/login', '/app', '/admin']) {
    const fa = await render(path, 'fa');
    const en = await render(path, 'en');
    expect(fa).not.toBe(en);
  }
  expect(await render('/', 'en')).toContain('Switch language to Persian');
  expect(await render('/app/settings', 'en')).toContain('Color theme');
});
