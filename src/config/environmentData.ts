import * as fs from 'fs';
import * as path from 'path';
import { ROOT_DIR, settings } from './env';
import { findSecret, requireSecret } from './secrets';

export const APPLICANT_PASSWORD = 'APPLICANT_PASSWORD';

interface EnvironmentBlock {
  programUrl: string;
  applicantEmailDomain?: string;
}

/**
 * The active environment's block of tests/data/environments.json (keys matched case-insensitively).
 * The file holds no secrets: the applicant password is resolved on first use from the environment.
 */
export class EnvironmentData {
  readonly environment: string;
  readonly programUrl: string;
  readonly applicantEmailDomain: string;
  private password?: string;

  constructor(environment = settings.testEnv, file = path.join(ROOT_DIR, 'tests', 'data', 'environments.json')) {
    const root = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')) as Record<
      string,
      Record<string, unknown>
    >;
    const key = Object.keys(root).find((k) => k.toLowerCase() === environment.toLowerCase());
    if (!key) {
      throw new Error(
        `[EnvironmentData] Environment '${environment}' not found in ${file}. Available: ${Object.keys(root).join(', ')}`,
      );
    }
    const block = root[key];
    if (Object.keys(block).some((k) => k.toLowerCase() === 'applicantpassword')) {
      throw new Error(
        `[EnvironmentData] ${file} contains 'applicantPassword'. Secrets must not be stored in tracked files: ` +
          `remove it and set the ${APPLICANT_PASSWORD} environment variable (or a local .env file) instead.`,
      );
    }
    const data = block as unknown as EnvironmentBlock;
    this.environment = environment;
    this.programUrl = data.programUrl;
    this.applicantEmailDomain = data.applicantEmailDomain ?? 'mailinator.com';
  }

  /** Resolved from outside the repository on first call; fails with instructions if it is not set. */
  get applicantPassword(): string {
    if (this.password === undefined) {
      this.password = requireSecret(APPLICANT_PASSWORD, this.environment);
    }
    return this.password;
  }

  /** Safe to print: the password is masked. */
  toString(): string {
    const set = findSecret(APPLICANT_PASSWORD, this.environment) !== undefined;
    return (
      `EnvironmentData{environment='${this.environment}', programUrl='${this.programUrl}', ` +
      `applicantPassword=${set ? "'****' (set)" : '(not set)'}}`
    );
  }
}
