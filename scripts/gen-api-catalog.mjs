// Lists tables and functions from migrations. Edge functions and manifest data join in M7.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
const dir = 'supabase/migrations';
const out = 'docs/API_CATALOG.md';
const rows = [];
const files = existsSync(dir)
  ? readdirSync(dir)
      .filter((f) => f.endsWith('.sql'))
      .sort()
  : [];
for (const file of files) {
  const module = file.match(/^\d{14}_(.+?)__/)?.[1] ?? '?';
  const sql = readFileSync(`${dir}/${file}`, 'utf8');
  for (const [, type, name] of sql.matchAll(
    /create\s+(?:or\s+replace\s+)?(table|function)\s+(?:public\.)?(\w+)/gi,
  ))
    rows.push(`| ${module} | ${type.toLowerCase()} | ${name} | ${file} |`);
}
const text = [
  '# API catalog (generated)',
  '',
  '| Module | Type | Name | Defined in |',
  '| --- | --- | --- | --- |',
  ...rows,
  '',
].join('\n');
if (process.argv.includes('--check')) {
  const current = existsSync(out) ? readFileSync(out, 'utf8').replaceAll('\r\n', '\n') : '';
  if (current !== text) {
    console.error('API catalog is stale. Run: npm run gen:api-catalog');
    process.exit(1);
  }
  console.log('api catalog ok');
} else writeFileSync(out, text);
