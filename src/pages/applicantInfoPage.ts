import { expect, Locator, Page } from '@playwright/test';
import { Address, Contributor, Registration } from '../data/applicantData';
import { ApplicationLedger } from '../helpers/answerLedger';
import { ApplicationPage } from './applicationPage';

/** Page 1, "Lets get to know you!": address details and the contributor who will recommend the applicant. */
export class ApplicantInfoPage extends ApplicationPage {
  readonly addContributorButton: Locator;
  /** One delete button per contributor already added. */
  readonly addedContributors: Locator;
  private readonly contributorDialog: Locator;

  constructor(page: Page, ledger: ApplicationLedger) {
    // A pattern, so the heading matches with or without the apostrophe ("Lets" / "Let's").
    super(page, ledger, /^Let'?s get to know you!?$/i);
    this.addContributorButton = page.getByRole('button', { name: 'Add Contributor' });
    this.addedContributors = page.getByRole('button', { name: 'Delete entry' });
    this.contributorDialog = page.getByRole('dialog', { name: 'Add Contributor' });
  }

  /** The name and e-mail are pre-filled from the registration: checks them against it and records them. */
  async expectPrefilledFrom(registration: Registration): Promise<void> {
    this.ledger.record(
      await this.title(),
      await this.field(this.page, 'First Name').expectValue(registration.firstName),
      await this.field(this.page, 'Last Name').expectValue(registration.lastName),
      await this.field(this.page, 'Email Address').expectValue(registration.email),
    );
  }

  /** Fills the address and records it. */
  async fillAddress(address: Address): Promise<void> {
    const title = await this.title();

    const street = this.field(this.page, 'Street Address');
    const state = this.field(this.page, 'State (Full)');
    const city = this.field(this.page, 'City');
    const zip = this.field(this.page, 'Zip Code');
    const country = this.field(this.page, 'Country');
    this.ledger.record(
      title,
      await street.fill(address.street),
      await state.choose(address.state),
      await city.fill(address.city),
      await zip.fill(address.zip),
      await country.choose(address.country),
    );
  }

  /** Adds a contributor through the dialog and records it as its own entry of this page. */
  async addContributor(contributor: Contributor): Promise<void> {
    const title = await this.title();
    const added = await this.addedContributors.count();
    await this.addContributorButton.click();
    await expect(this.contributorDialog).toBeVisible();

    const rows = [
      await this.field(this.contributorDialog, 'Contributor First Name').fill(contributor.firstName),
      await this.field(this.contributorDialog, 'Contributor Last Name').fill(contributor.lastName),
      await this.field(this.contributorDialog, 'Contributor Email Address').fill(contributor.email),
    ];
    // The confirmation only double-checks the typing; the review page shows the e-mail once, so it is not recorded.
    await this.field(this.contributorDialog, 'Confirm Contributor Email Address').fill(contributor.email);
    rows.push(await this.field(this.contributorDialog, 'Message').fill(contributor.message));

    await this.contributorDialog.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(this.contributorDialog).toBeHidden();
    await expect(this.addedContributors).toHaveCount(added + 1);
    this.ledger.addEntry(title, rows);
  }
}
