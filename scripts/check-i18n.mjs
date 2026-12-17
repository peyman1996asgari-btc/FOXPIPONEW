import { existsSync, readdirSync, readFileSync } from 'node:fs';

const flat = (o, p = '') =>
  Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? flat(v, `${p}${k}.`) : [[p + k, v]]));

// Every translation folder: core (common), shells and each module. Each needs fa.json and en.json with the same keys.
const targets = [
  { name: 'core', dir: 'src/core/i18n/locales' },
  { name: 'shells', dir: 'src/shells/locales' },
  ...readdirSync('src/modules', { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => ({ name: d.name, dir: `src/modules/${d.name}/locales` })),
];

const errors = [];
for (const { name, dir } of targets) {
  const files = ['fa', 'en'].map((l) => `${dir}/${l}.json`);
  if (!files.every((f) => existsSync(f))) {
    errors.push(`${name}: fa.json and en.json required`);
    continue;
  }
  const [fa, en] = files.map((f) => new Map(flat(JSON.parse(readFileSync(f, 'utf8')))));
  for (const key of new Set([...fa.keys(), ...en.keys()]))
    if (!String(fa.get(key) ?? '').trim() || !String(en.get(key) ?? '').trim())
      errors.push(`${name}: missing or empty "${key}"`);
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`i18n ok (${targets.length} folders)`);
