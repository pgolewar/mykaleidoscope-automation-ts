import { Locator, Page } from '@playwright/test';
import { EnvironmentData } from '../config/environmentData';
import { Registration } from '../data/applicantData';
import { BasePage } from './basePage';

/** New-account form shown after an unknown e-mail address is submitted on the sign-in page. */
export class RegistrationPage extends BasePage {
  readonly heading: Locator;
  readonly emailInput: Locator;
  private readonly firstNameInput: Locator;
  private readonly lastNameInput: Locator;
  private readonly mobilePhoneInput: Locator;
  private readonly passwordInput: Locator;
  private readonly ageConfirmation: Locator;
  private readonly submitButton: Locator;

  constructor(
    page: Page,
    private readonly environment: EnvironmentData,
  ) {
    super(page);
    this.heading = page.getByRole('heading', { name: /create your account/i });
    this.emailInput = page.getByRole('textbox', { name: 'Email Address' });
    this.firstNameInput = page.getByRole('textbox', { name: 'First Name' });
    this.lastNameInput = page.getByRole('textbox', { name: 'Last Name' });
    // The phone input has no label of its own: its accessible name is its placeholder.
    this.mobilePhoneInput = page.getByPlaceholder('1 (702) 123-4567');
    this.passwordInput = page.getByRole('textbox', { name: 'Create a Password' });
    this.ageConfirmation = page.getByRole('checkbox', { name: /at least 13 years old/i });
    this.submitButton = page.getByRole('button', { name: 'Submit' });
  }

  /**
   * Fills the form (the e-mail is pre-filled and locked), confirms the age requirement and submits. The
   * password comes from the environment, never from test data.
   */
  async register(applicant: Registration): Promise<void> {
    await this.firstNameInput.fill(applicant.firstName);
    await this.lastNameInput.fill(applicant.lastName);
    // The field starts with the "+1" country prefix: type after it instead of replacing it.
    await this.mobilePhoneInput.click();
    await this.page.keyboard.press('End');
    await this.mobilePhoneInput.pressSequentially(applicant.phone);
    await this.fillSecret(this.passwordInput, this.environment.applicantPassword);
    await this.ageConfirmation.check();
    await this.clickUntilUrlChanges(this.submitButton);
  }
}
