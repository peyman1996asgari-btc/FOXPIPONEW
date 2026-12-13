import { existsSync, readdirSync, readFileSync } from 'node:fs';
const root = 'src/modules';
const flat = (o, p = '') =>
  Object.entries(o).flatMap(([k, v]) =>
    v && typeof v === 'object' ? flat(v, `${p}${k}.`) : [[p + k, v]],
  );
const errors = [];
for (const d of readdirSync(root, { withFileTypes: true }).filter((x) => x.isDirectory())) {
  const files = ['fa', 'en'].map((l) => `${root}/${d.name}/locales/${l}.json`);
  if (!files.every((f) => existsSync(f))) {
    errors.push(`${d.name}: fa.json and en.json required`);
    continue;
  }
  const [fa, en] = files.map((f) => new Map(flat(JSON.parse(readFileSync(f, 'utf8')))));
  for (const key of new Set([...fa.keys(), ...en.keys()]))
    if (!String(fa.get(key) ?? '').trim() || !String(en.get(key) ?? '').trim())
      errors.push(`${d.name}: missing or empty "${key}"`);
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('i18n ok');
