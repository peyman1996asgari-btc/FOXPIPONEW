// Basic checks. URL duplicates and API/event usage comparison arrive with the registry (M2).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
const root = 'src/modules';
const errors = [];
const ids = readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
for (const id of ids) {
  const dir = `${root}/${id}`;
  for (const f of ['manifest.ts', 'README.md', 'locales/fa.json', 'locales/en.json', 'tests'])
    if (!existsSync(`${dir}/${f}`)) errors.push(`${id}: missing ${f}`);
  if (!/^[a-z][a-z0-9-]{1,31}$/.test(id)) errors.push(`${id}: invalid module id`);
  if (!existsSync(`${dir}/manifest.ts`)) continue;
  const src = readFileSync(`${dir}/manifest.ts`, 'utf8');
  if (!new RegExp(`\\bid:\\s*['"]${id}['"]`).test(src)) errors.push(`${id}: id != folder name`);
  if (!/\bcontract:\s*1\b/.test(src)) errors.push(`${id}: contract must be 1`);
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`manifests ok (${ids.length} modules)`);
