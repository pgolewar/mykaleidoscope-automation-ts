import * as fs from 'fs';
import * as path from 'path';
import { settings } from './env';

/**
 * Runs once per `playwright test` invocation, before any scenario. Clears the previous run's Allure results
 * so the report describes only this run (otherwise results of every earlier run pile up).
 * Set KEEP_ALLURE_RESULTS=true to keep them, e.g. to combine several runs into one report.
 */
export default function globalSetup(): void {
  if (process.env.KEEP_ALLURE_RESULTS === 'true') {
    return;
  }
  fs.rmSync(path.join(settings.reportsDir, 'allure-results'), { recursive: true, force: true });
}
