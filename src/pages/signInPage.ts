import { Locator, Page } from '@playwright/test';
import { BasePage } from './basePage';

/** "Sign In To Kaleidoscope": one e-mail field, then Next (the same form signs in or starts a sign-up). */
export class SignInPage extends BasePage {
  readonly heading: Locator;
  private readonly emailInput: Locator;
  private readonly nextButton: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Sign In To Kaleidoscope' });
    this.emailInput = page.getByRole('textbox', { name: 'Email Address' });
    this.nextButton = page.getByRole('button', { name: 'Next' });
  }

  async continueWithEmail(email: string): Promise<void> {
    await this.emailInput.fill(email);
    await this.clickAndExpectNavigation(this.nextButton);
  }
}
