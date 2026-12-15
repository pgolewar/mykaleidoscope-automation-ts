import { expect, Locator, Page, test } from '@playwright/test';
import { AnswerRow, ApplicationLedger, SectionRecord } from '../helpers/answerLedger';
import { escapeRegExp, inOrder } from '../helpers/text';
import { BasePage } from './basePage';

/**
 * The review page, submission, and the read-only state after submission.
 *
 * Every completed application page is a section of a single-open accordion named "<n>.<page heading>".
 * Single answers are list items holding the question and its answer; repeating answers (activities,
 * contributors) are collapsed entries inside the section, each opened on its own.
 */
export class ReviewPage extends BasePage {
  readonly heading: Locator;
  readonly submitButton: Locator;
  /** The "Edit" link every section offers until the application is submitted. */
  readonly editLinks: Locator;
  private readonly applicationTab: Locator;

  constructor(
    page: Page,
    private readonly ledger: ApplicationLedger,
  ) {
    super(page);
    this.heading = page.getByText('Review Your Application', { exact: true });
    this.submitButton = page.getByRole('button', { name: 'Submit', exact: true });
    this.editLinks = page.getByRole('link', { name: 'Edit', exact: true });
    this.applicationTab = page.getByRole('tabpanel', { name: 'Application' });
  }

  sectionToggle(title: string): Locator {
    return this.applicationTab.getByRole('button', { name: new RegExp(`^\\d+\\.${escapeRegExp(title)}`) });
  }

  private sectionPanel(title: string): Locator {
    return this.applicationTab.getByRole('region', { name: new RegExp(`^\\d+\\.${escapeRegExp(title)}`) });
  }

  /** Opens a section (only one is open at a time) unless it is already open. */
  async openSection(title: string): Promise<Locator> {
    const toggle = this.sectionToggle(title);
    if ((await toggle.getAttribute('aria-expanded')) !== 'true') {
      await toggle.click();
    }
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    return this.sectionPanel(title);
  }

  /** Every page completed during the application is listed and offers an Edit link, and Submit is enabled. */
  async expectReadyToSubmit(): Promise<void> {
    await expect(this.heading).toBeVisible();
    const titles = this.ledger.sections.map((section) => section.title);
    for (const title of titles) {
      await expect(this.sectionToggle(title), `The review should list '${title}'`).toBeVisible();
    }
    await expect(this.editLinks, 'Every page should offer Edit before submission').toHaveCount(titles.length);
    await expect(this.submitButton).toBeEnabled();
  }

  /** No question of any completed page is shown as unanswered or incomplete. */
  async expectNothingUnanswered(): Promise<void> {
    for (const { title } of this.ledger.sections) {
      await this.openSection(title);
      await expect(
        this.applicationTab.getByText(/unanswered|not answered|incomplete|not started|missing|no response/i),
        `'${title}' should have no unanswered question`,
      ).toHaveCount(0);
    }
  }

  /** Every answer recorded while filling the application is shown on its own question's row. */
  async expectEnteredAnswersShown(): Promise<void> {
    expect(this.ledger.answerCount, 'Answers should have been recorded while filling the application').toBeGreaterThan(
      0,
    );
    for (const section of this.ledger.sections) {
      await test.step(`Review shows the answers of '${section.title}'`, async () => {
        const panel = await this.openSection(section.title);
        await this.expectRows(panel, section);
        await this.expectEntries(panel, section);
      });
    }
  }

  private async expectRows(panel: Locator, section: SectionRecord): Promise<void> {
    for (const row of section.rows) {
      if (row.kind === 'file') {
        await expect(panel, mismatch(section.title, `uploaded file '${row.value}'`)).toContainText(row.value);
        continue;
      }
      const item = panel
        .getByRole('listitem')
        .filter({ has: this.page.getByText(row.question, { exact: true }) })
        .last();
      await expect(item.getByRole('paragraph').last(), mismatch(section.title, row.question)).toHaveText(row.value);
    }
  }

  /** Opens each repeating entry in turn and checks its questions and answers, in order, and nothing else. */
  private async expectEntries(panel: Locator, section: SectionRecord): Promise<void> {
    for (const [index, entry] of section.entries.entries()) {
      const title = entry.rows[0].value;
      const name = new RegExp(`^${index + 1}\\.\\s*${escapeRegExp(title)}`);
      const toggle = panel.getByRole('button', { name });
      await expect(
        toggle,
        mismatch(section.title, `entry ${index + 1} ('${title}') should be listed once`),
      ).toHaveCount(1);
      if ((await toggle.getAttribute('aria-expanded')) !== 'true') {
        await toggle.click();
      }
      await expect(
        panel.getByRole('region', { name }),
        mismatch(section.title, `entry ${index + 1} ('${title}')`),
      ).toHaveText(inOrder(entry.rows.flatMap(rowParts)));
    }
  }

  async submit(): Promise<void> {
    await this.submitButton.click();
    await expect(this.page).toHaveURL(/\/applicant\/applications/);
  }

  /** Remembers the application's address, to come back to it after submitting. */
  rememberApplicationUrl(): string {
    this.ledger.applicationUrl = this.page.url();
    return this.ledger.applicationUrl;
  }

  async returnToApplication(): Promise<void> {
    if (!this.ledger.applicationUrl) {
      throw new Error('The application URL was not remembered before submitting.');
    }
    await this.page.goto(this.ledger.applicationUrl, { waitUntil: 'domcontentloaded' });
  }

  /** After submission Submit is disabled and no section offers Edit. */
  async expectReadOnly(): Promise<void> {
    await expect(this.heading).toBeVisible();
    for (const { title } of this.ledger.sections) {
      await expect(this.sectionToggle(title), `The submitted application should still list '${title}'`).toBeVisible();
    }
    await expect(this.submitButton).toBeDisabled();
    await expect(this.editLinks).toHaveCount(0);
  }

  /**
   * Opens every application page directly by its address, bypassing the review page, and checks that no
   * answer can be changed: every input and every add, edit, delete or upload action is disabled.
   * Back, Save and Next Page only move between pages, so they are not part of the check.
   */
  async expectEveryPageLocked(): Promise<void> {
    const pages = this.ledger.sections.filter((section): section is SectionRecord & { url: string } =>
      Boolean(section.url),
    );
    expect(pages.length, 'Page addresses should have been recorded during the application').toBeGreaterThan(0);
    for (const { title, url } of pages) {
      await test.step(`'${title}' cannot be edited when opened directly`, async () => {
        await this.page.goto(url, { waitUntil: 'domcontentloaded' });
        const main = this.page.getByRole('main');
        await expect(main.getByRole('heading', { level: 2, name: title, exact: true })).toBeVisible();

        const editable = main
          .getByRole('textbox')
          .or(main.getByRole('checkbox'))
          .or(main.getByRole('radio'))
          .or(main.getByRole('button', { name: EDITING_ACTIONS }));
        await expect(editable.first(), `'${title}' should show its answers`).toBeVisible();
        for (const control of await editable.all()) {
          await expect(control, `'${title}' should not allow editing after submission`).toBeDisabled();
        }
      });
    }
  }
}

/** Buttons that change an answer (as opposed to Back, Save and Next Page, which only navigate). */
const EDITING_ACTIONS = /^(Add Entry|Add Contributor|Edit entry|Delete entry|delete|Upload File|Choose Existing File)$/;

const rowParts = (row: AnswerRow): string[] => [row.question, row.value];

/** Worded for the "review page does not match" Allure category in playwright.config.ts. */
const mismatch = (section: string, what: string): string =>
  `The review page does not match the entered answers: '${section}' → ${what}`;
