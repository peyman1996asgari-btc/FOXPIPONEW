// Creates the small hidden files that a GitHub web upload drops. Existing files are never overwritten.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

const files = {
  '.gitignore': 'node_modules\ndist\n.env\n.env.*\n!.env.example\ntest-results\nplaywright-report\n',
  '.prettierrc': '{ "singleQuote": true, "printWidth": 110, "trailingComma": "all" }\n',
  '.prettierignore': 'dist\npackage-lock.json\ndocs/API_CATALOG.md\n',
  '.gitattributes': '* text=auto eol=lf\n',
  '.env.example': 'VITE_SUPABASE_URL=\nVITE_SUPABASE_ANON_KEY=\n',
};
for (const [name, text] of Object.entries(files)) {
  if (!existsSync(name)) {
    writeFileSync(name, text);
    console.log(`created ${name}`);
  }
}
mkdirSync('supabase/migrations', { recursive: true });
