import { expect, Locator, Page } from '@playwright/test';
import { Activity } from '../data/applicantData';
import { ApplicationLedger } from '../helpers/answerLedger';
import { ApplicationPage } from './applicationPage';

/** Page 2, "Extracurricular Activities": at least two entries are required. */
export class ExtracurricularPage extends ApplicationPage {
  /** The message shown when Next Page is pressed with fewer than two activities. */
  readonly minimumEntriesMessage: Locator;
  /** One delete button per activity already added. */
  readonly addedActivities: Locator;
  private readonly addEntryButton: Locator;
  private readonly entryDialog: Locator;

  constructor(page: Page, ledger: ApplicationLedger) {
    super(page, ledger, 'Extracurricular Activities');
    this.minimumEntriesMessage = page.getByText(/at least 2 entries/i);
    this.addedActivities = page.getByRole('button', { name: 'Delete entry' });
    this.addEntryButton = page.getByRole('button', { name: 'Add Entry' });
    this.entryDialog = page.getByRole('dialog', { name: 'Add Entry' });
  }

  /** Adds one activity through the "Add Entry" dialog and records it as an entry of this page. */
  async addActivity(activity: Activity): Promise<void> {
    const title = await this.title();
    const added = await this.addedActivities.count();
    await this.addEntryButton.click();
    await expect(this.entryDialog).toBeVisible();

    const rows = [
      await this.field(this.entryDialog, 'Extracurricular Activity Name').fill(activity.name),
      await this.field(this.entryDialog, 'Total Number of Years Involved').fill(activity.yearsInvolved),
      await this.field(
        this.entryDialog,
        'List any leadership roles, offices, honors and recognitions related to this activity',
      ).fill(activity.leadershipRoles),
      await this.field(this.entryDialog, 'Description of Involvement').fill(activity.description),
    ];

    await this.entryDialog.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(this.entryDialog).toBeHidden();
    await expect(this.addedActivities).toHaveCount(added + 1);
    await expect(this.page.getByRole('main').getByText(activity.name, { exact: true })).toBeVisible();
    this.ledger.addEntry(title, rows);
  }

  /** A single click on Next Page, used to prove the page refuses to continue with too few activities. */
  async tryToContinue(): Promise<void> {
    await this.nextButton.click();
  }
}
