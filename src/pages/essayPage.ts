import { expect, Locator, Page } from '@playwright/test';
import { EssayType, ESSAY_TYPES } from '../data/applicantData';
import { ApplicationLedger } from '../helpers/answerLedger';
import { escapeRegExp } from '../helpers/text';
import { ApplicationPage } from './applicationPage';

const SELECTION_QUESTION = 'Please select the essay types you want to write about:';

/** The label of the essay box each type shows ("Other" asks for an essay on any topic). */
const ESSAY_BOX_LABEL: Record<EssayType, string> = {
  Cars: 'Essay about Cars',
  School: 'Essay about School',
  Other: 'Provide an essay about any topic',
};

/** Page 4, "Essay": choose the essay types, then write one essay per chosen type. */
export class EssayPage extends ApplicationPage {
  /** Every essay box currently shown. */
  readonly essayBoxes: Locator;
  private readonly essayTypes: Locator;

  constructor(page: Page, ledger: ApplicationLedger) {
    super(page, ledger, 'Essay');
    this.essayTypes = page.getByRole('group', { name: SELECTION_QUESTION });
    // Only the essay boxes themselves, matched by their labels, not every textbox on the page.
    const labels = ESSAY_TYPES.map((type) => escapeRegExp(ESSAY_BOX_LABEL[type])).join('|');
    this.essayBoxes = page.getByRole('textbox', { name: new RegExp(`^(${labels})$`) });
  }

  essayTypeOption(type: EssayType): Locator {
    return this.essayTypes.getByRole('checkbox', { name: type, exact: true });
  }

  essayBox(type: EssayType): Locator {
    return this.page.getByRole('textbox', { name: ESSAY_BOX_LABEL[type], exact: true });
  }

  /** Leaves exactly the given types chosen and records the choice, listed in page order as the review shows it. */
  async chooseOnly(types: EssayType[]): Promise<void> {
    for (const type of ESSAY_TYPES) {
      const option = this.essayTypeOption(type);
      if (types.includes(type)) {
        await option.check();
      } else {
        await option.uncheck();
      }
    }
    const chosen = ESSAY_TYPES.filter((type) => types.includes(type)).join(', ');
    this.ledger.record(await this.title(), { question: SELECTION_QUESTION, value: chosen });
  }

  /** Writes the essay for each given type and records it under the label of its box. */
  async writeEssays(essays: Partial<Record<EssayType, string>>): Promise<void> {
    const title = await this.title();
    for (const type of ESSAY_TYPES) {
      const essay = essays[type];
      if (essay === undefined) {
        continue;
      }
      await this.essayBox(type).fill(essay);
      await expect(this.essayBox(type), `The ${type} essay should hold the test data`).toHaveValue(essay);
      this.ledger.record(title, { question: ESSAY_BOX_LABEL[type], value: essay });
    }
  }
}
