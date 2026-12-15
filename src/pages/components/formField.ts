import { expect, Locator } from '@playwright/test';
import { AnswerRow } from '../../helpers/answerLedger';

/**
 * One labelled text input of the application form. It pairs the label shown to the user (which is also the
 * question text on the review page) with the input's locator.
 *
 * Every action asserts that the input then holds exactly the test data, and returns that test data as the
 * answer the review page must show. The expected value always comes from the test data, never from the page,
 * so a value the application alters or truncates fails the test.
 */
export class FormField {
  constructor(
    readonly label: string,
    readonly input: Locator,
  ) {}

  async fill(value: string): Promise<AnswerRow> {
    await this.input.fill(value);
    return this.expectValue(value);
  }

  /** A searchable dropdown: type to filter, then click the option with exactly this text. */
  async choose(option: string): Promise<AnswerRow> {
    await this.input.click();
    await this.input.fill(option);
    await this.input.page().getByRole('option', { name: option, exact: true }).click();
    return this.expectValue(option);
  }

  /** Asserts the input holds `value` (for example a field pre-filled from the registration). */
  async expectValue(value: string): Promise<AnswerRow> {
    await expect(this.input, `'${this.label}' should hold the test data`).toHaveValue(value);
    return { question: this.label, value };
  }

  /**
   * A date picker: opens the calendar and picks the first day of the month it shows. The date depends on
   * the day the test runs, so this is the one answer taken from the page after it is picked.
   */
  async pickFirstDayOfShownMonth(): Promise<AnswerRow> {
    await this.input.click();
    // Day buttons are named like "1 December 2026"; the first match is the shown month's first day.
    await this.input
      .page()
      .getByRole('button', { name: /^1 [A-Za-z]+ \d{4}$/ })
      .first()
      .click();
    await expect(this.input).not.toHaveValue('');
    return { question: this.label, value: (await this.input.inputValue()).trim() };
  }
}
