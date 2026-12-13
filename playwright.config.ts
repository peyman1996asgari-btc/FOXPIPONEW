import { defineConfig } from '@playwright/test';

const sizes = [[390, 844], [768, 1024], [1024, 768], [1440, 900], [1920, 1080]] as const;

export default defineConfig({
  testDir: 'e2e',
  use: { baseURL: 'http://localhost:4173' },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
  },
  projects: sizes.map(([width, height]) => ({
    name: `${width}x${height}`,
    use: { viewport: { width, height } },
  })),
});
