import { MemoryRouter } from 'react-router';
import { expect, test } from 'vitest';
import { createI18n } from '@/core/i18n/init';
import { AppProviders } from './providers';
import { appResources } from './resources';
import { AppRoutes } from './router';
import { renderAsync } from './testUtils';

async function render(path: string, locale: 'fa' | 'en') {
  return renderAsync(
    <AppProviders i18n={createI18n(locale, appResources)}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </AppProviders>,
  );
}

test('every shell shows the language and theme buttons from the two system modules', async () => {
  for (const path of ['/', '/auth/login', '/app', '/admin']) {
    const html = await render(path, 'fa');
    expect(html, path).toContain('تغییر زبان به انگلیسی');
    expect(html, path).toContain('تغییر به تم روشن');
  }
});

test('switching the language changes every text, not just the direction', async () => {
  for (const path of ['/', '/auth/login', '/app', '/admin']) {
    const fa = await render(path, 'fa');
    const en = await render(path, 'en');
    expect(en, path).toContain('Switch language to Persian');
    expect(en, path).toContain('Switch to light theme');
    expect(fa).not.toBe(en);
  }
});
