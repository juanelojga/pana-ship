import { defineConfig } from 'playwright/test';

const baseURL = 'http://127.0.0.1:4173';

export default defineConfig({
  testDir: './ship-tests',
  webServer: { command: 'npm run start:e2e', url: baseURL, reuseExistingServer: false },
  use: { baseURL, screenshot: 'only-on-failure', trace: 'retain-on-failure' },
  forbidOnly: true,
  updateSnapshots: 'none',
  reporter: [['list'], ['json', { outputFile: 'ship-browser.json' }]],
});
