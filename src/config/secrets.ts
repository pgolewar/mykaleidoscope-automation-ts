import { loadDotEnv } from './env';

loadDotEnv();

/**
 * Secrets (passwords) come from outside the repository, never from tracked files.
 * For secret NAME and environment `qa` the first non-blank value wins:
 *   1. environment variable QA_NAME   (environment-specific)
 *   2. environment variable NAME      (typical for CI, as a masked variable)
 *   3. the same names in a local, git-ignored .env file (loaded into the environment, shell wins)
 * Values are never printed.
 */
export function findSecret(name: string, environment: string): string | undefined {
  const candidates = [`${environment.toUpperCase()}_${name}`, name];
  for (const key of candidates) {
    const value = process.env[key];
    if (value !== undefined && value.trim() !== '') {
      return value.trim();
    }
  }
  return undefined;
}

export function requireSecret(name: string, environment: string): string {
  const value = findSecret(name, environment);
  if (value === undefined) {
    const specific = `${environment.toUpperCase()}_${name}`;
    throw new Error(
      `[secrets] Secret '${name}' is not set. Provide it in one of these ways:\n` +
        `  - environment variable ${specific} or ${name}` +
        `  (PowerShell: $env:${name}='<value>'   cmd: set ${name}=<value>)\n` +
        `  - a local .env file in the project root containing ${name}=<value>` +
        ' (copy .env.example; .env is git-ignored)',
    );
  }
  return value;
}
