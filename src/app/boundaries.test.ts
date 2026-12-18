import { ESLint } from 'eslint';
import { describe, expect, test } from 'vitest';

const eslint = new ESLint();

async function messages(filePath: string, code: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? [])
    .filter((m) => m.ruleId === 'foxpipo/layer-boundaries')
    .map((m) => m.message);
}

// A deliberately wrong file must break lint: this is the test of the boundary rule itself (architecture 5 and 17.2).
describe('layer boundaries are enforced by ESLint', { timeout: 60_000 }, () => {
  test('a module importing another module fails (rule R3)', async () => {
    const found = await messages(
      'src/modules/alpha/pages/Bad.ts',
      "import x from '@/modules/beta/manifest';\nexport default x;\n",
    );
    expect(found).toHaveLength(1);
    expect(found[0]).toContain('Event Bus');
  });

  test('relative paths, dynamic import and re-export are caught too', async () => {
    const relative = await messages(
      'src/modules/alpha/pages/Bad.ts',
      "import x from '../../beta/manifest';\nexport default x;\n",
    );
    const dynamic = await messages(
      'src/modules/alpha/pages/Bad.ts',
      "export const load = () => import('@/modules/beta/pages/Page');\n",
    );
    const reexport = await messages(
      'src/modules/alpha/index.ts',
      "export { default } from '@/modules/beta/manifest';\n",
    );
    expect([relative.length, dynamic.length, reexport.length]).toEqual([1, 1, 1]);
  });

  test('a module may use core, shared, contracts and its own files', async () => {
    const code = [
      "import { defineModule } from '@/core/modules/types';",
      "import { Button } from '@/shared/ui';",
      "import type { EventType } from '@/contracts/events';",
      "import local from '@/modules/alpha/components/Local';",
      "import sibling from '../components/Local';",
      'export default [defineModule, Button, local, sibling] as unknown as EventType[];',
    ].join('\n');
    expect(await messages('src/modules/alpha/pages/Good.ts', code)).toEqual([]);
  });

  test('a module may not import shells or app', async () => {
    expect(
      await messages('src/modules/alpha/a.ts', "import x from '@/shells/app/AppShell';\nexport default x;\n"),
    ).toHaveLength(1);
    expect(
      await messages('src/modules/alpha/a.ts', "import x from '@/app/router';\nexport default x;\n"),
    ).toHaveLength(1);
  });

  test('core, shared and contracts keep their direction', async () => {
    expect(
      await messages('src/core/a.ts', "import x from '@/modules/journal/manifest';\nexport default x;\n"),
    ).toHaveLength(1);
    expect(
      await messages('src/core/a.ts', "import x from '@/shells/app/AppShell';\nexport default x;\n"),
    ).toHaveLength(1);
    expect(
      await messages('src/shared/a.ts', "import x from '@/core/events/bus';\nexport default x;\n"),
    ).toHaveLength(1);
    expect(
      await messages('src/contracts/a.ts', "import x from '@/shared/ui';\nexport default x;\n"),
    ).toHaveLength(1);
    expect(await messages('src/core/a.ts', "import x from '@/shared/ui';\nexport default x;\n")).toEqual([]);
  });

  test('shells use core and shared but not modules; app may wire everything', async () => {
    expect(
      await messages('src/shells/a.ts', "import x from '@/modules/journal/manifest';\nexport default x;\n"),
    ).toHaveLength(1);
    expect(await messages('src/shells/a.ts', "import x from '@/core/modules';\nexport default x;\n")).toEqual(
      [],
    );
    expect(
      await messages('src/app/a.ts', "import x from '@/modules/journal/manifest';\nexport default x;\n"),
    ).toEqual([]);
  });

  test('npm packages are never restricted', async () => {
    expect(
      await messages('src/modules/alpha/a.ts', "import React from 'react';\nexport default React;\n"),
    ).toEqual([]);
  });
});
