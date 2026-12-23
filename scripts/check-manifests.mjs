// Manifest checks (architecture 17.1). Final-URL duplicates, contract/id/route rules and event names are enforced at startup
// by the real registry and tested in src/core/modules/registry.test.ts. This script checks the folder and compares the
// declared emits/listens/api with what the module code really uses.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = 'src/modules';
const errors = [];
const ids = readdirSync(root, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name);

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

/** Strings inside the array that follows `key:` (for example emits: ['a', 'b']). */
const listOf = (src, key) => {
  const match = src.match(new RegExp(`\\b${key}:\\s*\\[([^\\]]*)\\]`));
  return match ? [...match[1].matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1]) : [];
};
const apiListOf = (src, key) => {
  const api = src.match(/\bapi:\s*\{([\s\S]*?)\}\s*,?\s*\}\)/)?.[1] ?? '';
  return listOf(api, key);
};
const usedIn = (code, regex) => [...code.matchAll(regex)].map((m) => m[1]);
const sameSet = (a, b) => [...new Set(a)].sort().join('|') === [...new Set(b)].sort().join('|');

for (const id of ids) {
  const dir = `${root}/${id}`;
  for (const f of ['manifest.ts', 'README.md', 'locales/fa.json', 'locales/en.json', 'tests'])
    if (!existsSync(`${dir}/${f}`)) errors.push(`${id}: missing ${f}`);
  if (!/^[a-z][a-z0-9-]{1,31}$/.test(id)) errors.push(`${id}: invalid module id`);
  if (!existsSync(`${dir}/manifest.ts`)) continue;
  const src = readFileSync(`${dir}/manifest.ts`, 'utf8');
  if (!new RegExp(`\\bid:\\s*['"]${id}['"]`).test(src)) errors.push(`${id}: id != folder name`);
  if (!/\bcontract:\s*1\b/.test(src)) errors.push(`${id}: contract must be 1`);
  if (!new RegExp(`\\bnameKey:\\s*['"]${id}:name['"]`).test(src))
    errors.push(`${id}: nameKey must be "${id}:name"`);

  // Real usage in the module code (tests excluded) against what the manifest declares.
  const code = walk(dir)
    .filter(
      (f) =>
        /\.(ts|tsx)$/.test(f) &&
        !f.includes('/tests/') &&
        !/\.test\.tsx?$/.test(f) &&
        !f.endsWith('manifest.ts'),
    )
    .map((f) => readFileSync(f, 'utf8'))
    .join('\n');
  const checks = [
    ['emits', listOf(src, 'emits'), usedIn(code, /\bbus\.emit\(\s*['"]([^'"]+)['"]/g)],
    ['listens', listOf(src, 'listens'), usedIn(code, /\bbus\.on\(\s*['"]([^'"]+)['"]/g)],
    ['api.tables', apiListOf(src, 'tables'), usedIn(code, /(?<!\.storage)\.from\(\s*['"]([^'"]+)['"]/g)],
    ['api.rpc', apiListOf(src, 'rpc'), usedIn(code, /\.rpc\(\s*['"]([^'"]+)['"]/g)],
    ['api.functions', apiListOf(src, 'functions'), usedIn(code, /\.invoke\(\s*['"]([^'"]+)['"]/g)],
  ];
  for (const [what, declared, used] of checks) {
    // A module may declare an event it only emits through its manifest "alert.requested" style helper, so only "used but undeclared" and "declared but unused" are both errors.
    if (!sameSet(declared, used))
      errors.push(`${id}: ${what} declared [${declared.join(', ')}] but code uses [${used.join(', ')}]`);
  }
  if (apiListOf(src, 'tables').length > 0 && !existsSync(`${dir}/db/SCHEMA.md`))
    errors.push(`${id}: missing db/SCHEMA.md`);
}
// Migrations (rule R6 and decision D17): every table has RLS enabled in the same file, and every feature module registers a closed row.
const migrationDir = 'supabase/migrations';
const migrations = existsSync(migrationDir)
  ? readdirSync(migrationDir).filter((f) => f.endsWith('.sql'))
  : [];
const versions = migrations.map((f) => f.slice(0, 14));
if (new Set(versions).size !== versions.length) errors.push('migrations: two files share the same timestamp');
for (const file of migrations) {
  const sql = readFileSync(`${migrationDir}/${file}`, 'utf8');
  for (const [, table] of sql.matchAll(/create\s+table\s+public\.(\w+)/gi))
    if (
      !new RegExp(`alter\\s+table\\s+public\\.${table}\\s+enable\\s+row\\s+level\\s+security`, 'i').test(sql)
    )
      errors.push(`${file}: table ${table} has no "enable row level security"`);
}
for (const id of ids) {
  const manifest = existsSync(`${root}/${id}/manifest.ts`)
    ? readFileSync(`${root}/${id}/manifest.ts`, 'utf8')
    : '';
  if (!/\bkind:\s*['"]feature['"]/.test(manifest)) continue;
  const registered = migrations.some((f) => {
    const sql = readFileSync(`${migrationDir}/${f}`, 'utf8');
    return new RegExp(
      `insert\\s+into\\s+public\\.module_state[^;]*['"]${id}['"]\\s*,\\s*['"]disabled['"]`,
      'i',
    ).test(sql);
  });
  if (!registered) errors.push(`${id}: no migration registers it as disabled in module_state (decision D17)`);
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`manifests ok (${ids.length} modules)`);
