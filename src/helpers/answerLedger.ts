/** How a recorded answer is checked on the review page. */
export type AnswerKind = 'text' | 'file';

/** One question and the value the application held for it after it was entered. */
export interface AnswerRow {
  /** The question exactly as the review page shows it. */
  question: string;
  value: string;
  kind?: AnswerKind;
}

/** A repeating answer (an extracurricular activity, a contributor): shown as its own collapsed row. */
export interface EntryRecord {
  rows: AnswerRow[];
}

/** The answers given on one application page; the review page shows them under the same heading. */
export interface SectionRecord {
  title: string;
  /** The page's own address (/application/<id>/page/<id>), to reopen it after submission. */
  url?: string;
  rows: AnswerRow[];
  entries: EntryRecord[];
}

/**
 * Everything entered during one application run, kept so the review page can be checked against it.
 * The values are the test data itself (each field is first asserted to hold it), so an answer the
 * application alters fails the check. The only exception is the graduation date, which depends on the
 * day of the run and is read from the date picker. It never holds the password.
 */
export class ApplicationLedger {
  readonly sections: SectionRecord[] = [];
  applicationUrl?: string;

  /** The section for an application page heading, created on first use (pages keep completion order). */
  section(title: string): SectionRecord {
    const heading = title.trim();
    let section = this.sections.find((s) => s.title === heading);
    if (!section) {
      section = { title: heading, rows: [], entries: [] };
      this.sections.push(section);
    }
    return section;
  }

  record(title: string, ...rows: AnswerRow[]): void {
    this.section(title).rows.push(...rows);
  }

  addEntry(title: string, rows: AnswerRow[]): void {
    this.section(title).entries.push({ rows });
  }

  get answerCount(): number {
    return this.sections.reduce(
      (total, s) => total + s.rows.length + s.entries.reduce((n, e) => n + e.rows.length, 0),
      0,
    );
  }

  /** Data worth seeing in the report. */
  summary(): Record<string, string | number> {
    return {
      applicationUrl: this.applicationUrl ?? '-',
      pagesCompleted: this.sections.map((s) => s.title).join(' > ') || '-',
      pagesWithOwnAddress:
        this.sections
          .filter((s) => s.url)
          .map((s) => s.title)
          .join(' > ') || '-',
      repeatingEntriesRecorded: this.sections.flatMap((s) => s.entries).length,
      answersRecordedForReviewCheck: this.answerCount,
    };
  }
}
