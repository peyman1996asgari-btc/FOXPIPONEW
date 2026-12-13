// Run once: installs latest compatible versions and writes package-lock.json.
import { execSync } from 'node:child_process';
const run = (cmd) => execSync(cmd, { stdio: 'inherit' });
run('npm install react react-dom');
// typescript-eslint supports TS <6.1; stylelint-use-logical needs stylelint 16.
run(
  'npm install -D vite @vitejs/plugin-react "typescript@~6.0" @types/react @types/react-dom @types/node ' +
    'eslint @eslint/js typescript-eslint globals "stylelint@^16" "stylelint-config-standard@^39" ' +
    'stylelint-use-logical prettier vitest @playwright/test',
);
