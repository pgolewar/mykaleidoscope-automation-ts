import * as fs from 'fs';
import * as path from 'path';
import { expect, Locator, Page } from '@playwright/test';
import { settings } from '../config/env';
import { HighSchool } from '../data/applicantData';
import { ApplicationLedger } from '../helpers/answerLedger';
import { ApplicationPage } from './applicationPage';

/** Page 3, "High School Information": school details, graduation year and the transcript upload. */
export class HighSchoolPage extends ApplicationPage {
  private readonly uploadFileButton: Locator;

  constructor(page: Page, ledger: ApplicationLedger) {
    super(page, ledger, 'High School Information');
    this.uploadFileButton = page.getByRole('button', { name: 'Upload File' });
  }

  async fillSchoolDetails(school: HighSchool): Promise<void> {
    const title = await this.title();
    this.ledger.record(
      title,
      await this.field(this.page, 'High School Street Address').fill(school.street),
      await this.field(this.page, 'High School City').fill(school.city),
      await this.field(this.page, 'High School State (Full)').choose(school.state),
      await this.field(this.page, 'High School Zip Code').fill(school.zip),
      await this.field(this.page, 'GPA').fill(school.gpa),
      await this.field(this.page, 'Year of High School Graduation').pickFirstDayOfShownMonth(),
    );
  }

  /** The uploaded file's name, shown as a button once the upload has finished. */
  uploadedFile(fileName: string): Locator {
    return this.page.getByRole('button', { name: fileName, exact: true });
  }

  /** Uploads a file from tests/data/uploads and records it for the review check. */
  async uploadTranscript(fileName: string): Promise<void> {
    const filePath = path.join(settings.uploadsDir, fileName);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Transcript '${filePath}' not found. Put the file in tests/data/uploads/.`);
    }
    const fileChooser = this.page.waitForEvent('filechooser');
    await this.uploadFileButton.click();
    await (await fileChooser).setFiles(filePath);
    await expect(this.uploadedFile(fileName)).toBeVisible();
    this.ledger.record(await this.title(), { question: 'Transcript Upload', value: fileName, kind: 'file' });
  }
}
