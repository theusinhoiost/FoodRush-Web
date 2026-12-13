import { defineConfig, devices } from '@playwright/test';

const port = process.env['PLAYWRIGHT_PORT'] || '4200';
const baseURL = process.env['PLAYWRIGHT_BASE_URL'] || `http://localhost:${port}`;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 2 : 0,
  workers: process.env['CI'] ? 1 : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    trace: 'on',
    screenshot: 'on',
    video: 'on',
    launchOptions: {
      slowMo: process.env['SLOW_MO'] ? Number(process.env['SLOW_MO']) : 0,
    },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: port === '4200' ? 'npm start' : `npx ng serve --host 127.0.0.1 --port ${port}`,
    url: baseURL,
    reuseExistingServer: !process.env['CI'] && port === '4200',
    timeout: 120 * 1000,
  },
});
