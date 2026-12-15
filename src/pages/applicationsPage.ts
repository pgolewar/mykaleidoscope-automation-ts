import { Locator, Page } from '@playwright/test';
import { BasePage } from './basePage';

export type ApplicationStatus = 'All' | 'Qualified' | 'In Progress' | 'Submitted';

/** "Applications" (/applicant/applications): the applicant's list, with a status filter showing counts. */
export class ApplicationsPage extends BasePage {
  readonly heading: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('main').getByRole('heading', { level: 1, name: /^Welcome back/ });
  }

  /**
   * The status filter option, named with its count, for example "Submitted (1)". The native radio input is
   * visually hidden behind a styled label, so assert it with `toBeAttached()` rather than `toBeVisible()`:
   * the count is part of its accessible name.
   */
  statusFilter(status: ApplicationStatus, count: number): Locator {
    return this.page.getByRole('radio', { name: `${status} (${count})`, exact: true });
  }
}
