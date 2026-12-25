// Builds docs/MODULE_MAP.md from the module manifests (milestone M8). --check fails when the file is stale.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

const root = 'src/modules';
const out = 'docs/MODULE_MAP.md';

const one = (src, pattern) => src.match(pattern)?.[1] ?? '';
const list = (src, key) => {
  const inside = src.match(new RegExp(`\\b${key}:\\s*\\[([^\\]]*)\\]`))?.[1] ?? '';
  return [...inside.matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1]);
};
const cell = (values) => (values.length ? values.join(', ') : '-');

const modules = readdirSync(root, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(`${root}/${d.name}/manifest.ts`))
  .map((d) => {
    const src = readFileSync(`${root}/${d.name}/manifest.ts`, 'utf8');
    const pages = [...src.matchAll(/path:\s*'([^']*)',\s*shell:\s*'(\w+)'/g)].map(
      // Same rule as routeUrl() in src/core/modules/registry.ts.
      ([, path, shell]) => {
        const tail = path ? `/${path}` : '';
        if (shell === 'auth') return `/auth${tail}`;
        return `${shell === 'public' ? '' : `/${shell}`}/${d.name}${tail}`;
      },
    );
    return {
      id: d.name,
      kind: one(src, /kind:\s*'(\w+)'/),
      version: one(src, /version:\s*'([^']+)'/),
      pages,
      widgets: [...src.matchAll(/id:\s*'([a-z-]+\.[a-z-]+)'/g)].map((m) => m[1]),
      tables: list(src, 'tables'),
      emits: list(src, 'emits'),
      listens: list(src, 'listens'),
    };
  })
  .sort((a, b) => a.kind.localeCompare(b.kind) || a.id.localeCompare(b.id));

const text = [
  '# Module map (generated from the manifests)',
  '',
  'Modules never import each other. They meet only through the shell, `core`, `shared` and the events of',
  '`src/contracts/events.ts`.',
  '',
  '| Module | Kind | Version | Pages | Widgets | Tables | Sends | Receives |',
  '| --- | --- | --- | --- | --- | --- | --- | --- |',
  ...modules.map(
    (m) =>
      `| ${m.id} | ${m.kind} | ${m.version} | ${cell(m.pages)} | ${cell(m.widgets)} | ${cell(m.tables)} | ${cell(m.emits)} | ${cell(m.listens)} |`,
  ),
  '',
].join('\n');

if (process.argv.includes('--check')) {
  const current = existsSync(out) ? readFileSync(out, 'utf8').replaceAll('\r\n', '\n') : '';
  if (current !== text) {
    console.error('Module map is stale. Run: npm run gen:module-map');
    process.exit(1);
  }
  console.log('module map ok');
} else writeFileSync(out, text);
