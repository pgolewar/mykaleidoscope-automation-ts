import { expect, Locator, Page } from '@playwright/test';
import { settings } from '../config/env';

/** Base of every page object: it holds the Playwright page; locators and actions live in the subclasses. */
export abstract class BasePage {
  constructor(protected readonly page: Page) {}

  /** Clicks a button that navigates and waits for the URL to change. A click that does nothing fails. */
  protected async clickAndExpectNavigation(target: Locator): Promise<void> {
    const before = this.page.url();
    await target.click();
    await expect(this.page, `The page did not move on after clicking ${target.toString()}`).not.toHaveURL(before);
  }

  /**
   * Clicks until the URL changes. Only for the buttons where the app is known to ignore a click: Log In to
   * Apply (shown before the landing page is interactive), Submit on the registration form, and Next Page on
   * the application (pressed while the app is still saving). The click is never repeated once the URL has
   * changed (that would act on the next page). Everywhere else use `clickAndExpectNavigation`, so an
   * unresponsive button fails instead of being retried.
   */
  protected async clickUntilUrlChanges(target: Locator): Promise<void> {
    const before = this.page.url();
    try {
      await expect(async () => {
        if (this.page.url() !== before) {
          return;
        }
        await target.click({ timeout: 5_000 });
        await expect(this.page).not.toHaveURL(before, { timeout: 8_000 });
      }).toPass({ timeout: settings.waitTimeoutMs * (settings.retryCount + 1) });
    } catch (error) {
      // Worded for the "did not move on" Allure category in playwright.config.ts.
      throw new Error(
        `The page did not move on after clicking ${target.toString()} (still on ${before}). ` +
          'A validation message or a slow save probably kept it here.\n' +
          (error instanceof Error ? error.message : String(error)),
      );
    }
  }

  /**
   * Types a secret without it appearing in any report. `locator.fill(value)` is recorded by Playwright as a
   * step titled `Fill "<value>"` (HTML report, Allure, trace); setting the value through the native setter,
   * with the input/change events the app listens to, keeps it out of all of them.
   */
  protected async fillSecret(field: Locator, secret: string): Promise<void> {
    await field.click();
    await field.evaluate((element, value) => {
      const input = element as HTMLInputElement;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }, secret);
    await field.blur();
  }
}
