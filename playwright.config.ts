import { defineConfig } from '@playwright/test';

const sizes = [
  [390, 844],
  [768, 1024],
  [1024, 768],
  [1440, 900],
  [1920, 1080],
] as const;

export default defineConfig({
  testDir: 'e2e',
  use: {
    baseURL: 'http://localhost:4173',
    // Optional: use a Chromium that is already installed (PW_CHROMIUM_PATH), for machines that cannot download one.
    launchOptions: process.env.PW_CHROMIUM_PATH
      ? {
          executablePath: process.env.PW_CHROMIUM_PATH,
          args: [
            '--no-sandbox',
            '--single-process',
            '--no-zygote',
            '--disable-gpu',
            '--disable-dev-shm-usage',
          ],
        }
      : {},
  },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    // The test build talks to a fake Supabase address; the browser requests are answered inside the tests (e2e/support/mockSupabase.ts).
    env: { VITE_SUPABASE_URL: 'http://127.0.0.1:54321', VITE_SUPABASE_ANON_KEY: 'e2e-anon-key' },
  },
  projects: sizes.map(([width, height]) => ({
    name: `${width}x${height}`,
    use: { viewport: { width, height } },
  })),
});
