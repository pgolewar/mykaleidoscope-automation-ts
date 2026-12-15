import { Locator, Page } from '@playwright/test';
import { ApplicationLedger } from '../helpers/answerLedger';
import { startsWith } from '../helpers/text';
import { BasePage } from './basePage';
import { FormField } from './components/formField';

/** The address of one page of a saved application. */
const PAGE_ADDRESS = /\/application\/[^/]+\/page\/[^/]+/;

/**
 * Behaviour shared by every page of the multi-page application: its heading (which the review page uses as
 * the section name), labelled form fields, and Next Page.
 */
export abstract class ApplicationPage extends BasePage {
  readonly heading: Locator;
  readonly nextButton: Locator;

  /**
   * @param headingName the page's heading text (or a pattern for it), so each page object finds its own
   *   heading by name instead of "the first heading on the page".
   */
  constructor(
    page: Page,
    protected readonly ledger: ApplicationLedger,
    headingName: string | RegExp,
  ) {
    super(page);
    this.heading = page.getByRole('heading', { level: 2, name: headingName });
    this.nextButton = page.getByRole('button', { name: 'Next Page' });
  }

  /** The heading of this page, which is also its section name on the review page. */
  async title(): Promise<string> {
    return (await this.heading.innerText()).trim();
  }

  /** A text input found by its label, inside the page or a dialog. */
  protected field(scope: Page | Locator, label: string): FormField {
    return new FormField(label, scope.getByRole('textbox', { name: startsWith(label) }));
  }

  /**
   * Goes to the following application page (fails if a validation message keeps the page from moving on).
   * Before leaving, it records this page's own address so it can be reopened after submission. A page shown
   * on the temporary /application/start address has none yet, and is checked from the review page instead.
   */
  async goToNextPage(): Promise<void> {
    if (PAGE_ADDRESS.test(this.page.url())) {
      this.ledger.section(await this.title()).url = this.page.url();
    }
    await this.clickUntilUrlChanges(this.nextButton);
  }
}
