import { defineConfig } from '@playwright/test';
import * as os from 'os';
import * as path from 'path';
import { envString, settings } from './src/config/env';

const reports = settings.reportsDir;
const browser = envString('BROWSER', 'chromium') as 'chromium' | 'firefox' | 'webkit';

// Headed when HEADLESS=false, `--headed` or `--debug` is used. The CLI flags are only visible in the main
// process, so they are turned into HEADLESS=false here, which the worker processes inherit.
if (process.argv.includes('--headed') || process.argv.includes('--debug') || process.env.PWDEBUG) {
  process.env.HEADLESS = 'false';
}
const headless = envString('HEADLESS', 'true') !== 'false';

/**
 * Headless: a fixed 1920x1080 viewport. Headed: the real browser window (no fixed viewport), maximised in
 * Chromium, so the page fits the screen it runs on.
 */
const windowOptions = headless
  ? { viewport: { width: 1920, height: 1080 } }
  : {
      viewport: null,
      launchOptions: browser === 'chromium' ? { args: ['--start-maximized'] } : {},
    };

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  forbidOnly: !!process.env.CI,
  globalSetup: require.resolve('./src/config/globalSetup'),
  outputDir: path.join(reports, 'test-results'),
  // Every run registers a real account on the live site, so failures are not retried automatically.
  retries: 0,
  workers: settings.workers,
  fullyParallel: false,
  timeout: 10 * 60_000,
  expect: { timeout: settings.waitTimeoutMs },

  reporter: [
    ['list'],
    ['html', { outputFolder: path.join(reports, 'playwright-report'), open: 'never' }],
    [
      'allure-playwright',
      {
        resultsDir: path.join(reports, 'allure-results'),
        detail: true,
        suiteTitle: false,
        environmentInfo: {
          Application: 'Kaleidoscope Applicant Portal',
          Program: 'SDET Test Scholarship',
          Environment: settings.testEnv,
          Browser: browser,
          Headless: String(headless),
          Video: settings.videoMode,
          Node: process.version,
          OS: `${os.type()} ${os.release()}`,
          Framework: 'Playwright + TypeScript (page object model)',
        },
        categories: [
          {
            name: 'Application did not move on (validation or slow save)',
            messageRegex: '.*did not move on.*',
            matchedStatuses: ['failed', 'broken'],
          },
          {
            name: 'Review page does not match entered answers',
            messageRegex: '.*review page does not match.*',
            matchedStatuses: ['failed'],
          },
          {
            name: 'Missing secret / configuration',
            messageRegex: '.*(is not set|not found in).*',
            matchedStatuses: ['failed', 'broken'],
          },
          { name: 'Timeouts', messageRegex: '.*Timeout.*exceeded.*', matchedStatuses: ['failed', 'broken'] },
          {
            name: 'Assertion failures',
            messageRegex: '.*(expect|Expected|toBe|toHave).*',
            matchedStatuses: ['failed'],
          },
        ],
      },
    ],
  ],

  use: {
    browserName: browser,
    headless,
    ...windowOptions,
    actionTimeout: settings.waitTimeoutMs,
    navigationTimeout: 45_000,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    video: settings.videoMode === 'off' ? 'off' : { mode: settings.videoMode, size: { width: 1280, height: 720 } },
  },
});
