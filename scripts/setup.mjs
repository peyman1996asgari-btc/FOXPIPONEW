// Run once: installs latest compatible versions and writes package-lock.json.
import { execSync } from 'node:child_process';
import './ensure-files.mjs';
const run = (cmd) => execSync(cmd, { stdio: 'inherit' });
run(
  'npm install react react-dom react-router i18next react-i18next lucide-react @fontsource/vazirmatn @fontsource/exo-2 @supabase/supabase-js zod decimal.js',
);
// typescript-eslint supports TS <6.1; stylelint-use-logical needs stylelint 16.
run(
  'npm install -D vite @vitejs/plugin-react "typescript@~6.0" @types/react @types/react-dom @types/node ' +
    'eslint @eslint/js typescript-eslint globals "stylelint@^16" "stylelint-config-standard@^39" ' +
    '"stylelint-use-logical@^2" prettier vitest @playwright/test',
);
