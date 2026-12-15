import { Locator, Page } from '@playwright/test';
import { EnvironmentData } from '../config/environmentData';
import { BasePage } from './basePage';

/** The public scholarship program page. */
export class LandingPage extends BasePage {
  readonly heading: Locator;
  readonly logInToApplyButton: Locator;

  constructor(
    page: Page,
    private readonly environment: EnvironmentData,
  ) {
    super(page);
    this.heading = page.getByRole('heading', { level: 1 });
    this.logInToApplyButton = page.getByRole('button', { name: 'Log In to Apply' });
  }

  async open(): Promise<void> {
    await this.page.goto(this.environment.programUrl, { waitUntil: 'domcontentloaded' });
  }

  async logInToApply(): Promise<void> {
    // The button is shown before the page is interactive, and an early click is ignored (seen in a run with
    // a single click), so this one uses the retrying click.
    await this.clickUntilUrlChanges(this.logInToApplyButton);
  }
}
