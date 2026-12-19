// Writes src/core/api/database.types.ts from the dev Supabase project (rule: types come from the database, not by hand).
// Needs: `npx supabase login` once, and the project id of dev-foxpipo in SUPABASE_DEV_PROJECT_ID or as the first argument.
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const id = process.env.SUPABASE_DEV_PROJECT_ID ?? process.argv[2];
if (!id) {
  console.error(
    'Give the dev project id: npm run types:gen -- <project-id>   (or set SUPABASE_DEV_PROJECT_ID)',
  );
  process.exit(1);
}
const run = spawnSync('npx', ['supabase', 'gen', 'types', 'typescript', '--project-id', id], {
  encoding: 'utf8',
  shell: true,
});
if (run.status !== 0 || !run.stdout.trim()) {
  console.error(run.stderr || 'supabase gen types returned nothing');
  process.exit(run.status || 1);
}
writeFileSync('src/core/api/database.types.ts', run.stdout);
console.log('src/core/api/database.types.ts written');
