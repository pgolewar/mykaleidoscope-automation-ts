import * as fs from 'fs';
import * as path from 'path';

/** Project root (this file lives in src/config). */
export const ROOT_DIR = path.resolve(__dirname, '..', '..');

let dotEnvLoaded = false;

/**
 * Loads a local, git-ignored `.env` file into `process.env` with Node's built-in loader
 * (`process.loadEnvFile`, Node 20.12+). A variable already set in the shell always wins.
 */
export function loadDotEnv(): void {
  if (dotEnvLoaded) {
    return;
  }
  dotEnvLoaded = true;
  const file = path.join(ROOT_DIR, '.env');
  if (fs.existsSync(file)) {
    process.loadEnvFile(file);
  }
}

loadDotEnv();

export function envString(name: string, fallback: string): string {
  const value = process.env[name];
  return value === undefined || value.trim() === '' ? fallback : value.trim();
}

export function envInt(name: string, fallback: number): number {
  const value = process.env[name];
  if (value === undefined || value.trim() === '') {
    return fallback;
  }
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) {
    throw new Error(`[config] ${name}='${value}' is not a number.`);
  }
  return parsed;
}

/** Framework behaviour, overridable through environment variables (or .env). */
export const settings = {
  /** Active block of tests/data/environments.json. */
  testEnv: envString('TEST_ENV', 'qa').toLowerCase(),
  /** Max wait for an element or a web-first assertion. */
  waitTimeoutMs: envInt('WAIT_TIMEOUT_MS', 30_000),
  /** Extra attempts for "click Next until the page moves on". */
  retryCount: envInt('RETRY_COUNT', 2),
  /** retain-on-failure (default: video kept only for failed tests) | on | off */
  videoMode: envString('VIDEO_MODE', 'retain-on-failure') as 'on' | 'retain-on-failure' | 'off',
  workers: envInt('WORKERS', 1),
  uploadsDir: path.join(ROOT_DIR, 'tests', 'data', 'uploads'),
  reportsDir: path.join(ROOT_DIR, 'reports'),
};
