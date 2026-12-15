# mykaleidoscope-automation-ts

Playwright + **TypeScript** end-to-end tests for the Kaleidoscope applicant journey on the
[SDET Test Scholarship](https://apply.mykaleidoscope.com/program/sdet-test-scholarship). Tests are
`*.spec.ts` files, built with the **page object model** and Playwright's native locators (`getByRole`,
`getByLabel`, `getByText`), and reported with **Allure**.

## Tech stack

| Concern                       | Tool (pinned in `package.json`)                                                         |
| ----------------------------- | --------------------------------------------------------------------------------------- |
| Language                      | TypeScript 5.9, Node.js 20.12 or later                                                  |
| Browser automation and runner | `@playwright/test` 1.66                                                                 |
| Reporting                     | `allure-playwright` 3.16 + `allure` 3.22 CLI; Playwright HTML report as a second report |
| Code quality                  | ESLint 9 (`typescript-eslint`, `eslint-plugin-playwright`), Prettier 3                  |

No external services: everything runs locally against the live site.

## Setup

```powershell
npm install
npm run install:browsers
```

The registration needs a password. Set it as an environment variable (or in a git-ignored `.env`, see
`.env.example`):

```powershell
$env:APPLICANT_PASSWORD = '<a long, random-looking password>'
```

Lookup order: `<TEST_ENV>_APPLICANT_PASSWORD` (for example `QA_APPLICANT_PASSWORD`), then
`APPLICANT_PASSWORD`. It is typed through `BasePage.fillSecret`, which keeps it out of reports, traces and logs.

## Running the tests

```powershell
npm test                  # everything
npm run test:smoke        # @smoke: landing page only, no password needed
npm run test:e2e          # @e2e: the full journey (registers a real account)
npm run test:headed       # visible browser, real window size
npm run typecheck         # type-check the whole project
npm run lint              # ESLint with the Playwright rules (lint:fix to auto-fix)
npm run format            # format with Prettier (format:check only checks)
npm run verify            # typecheck + lint + format check: run before every commit
```

Settings come from environment variables (see `.env.example`): `TEST_ENV`, `BROWSER`, `HEADLESS`,
`WAIT_TIMEOUT_MS`, `RETRY_COUNT`, `VIDEO_MODE`, `WORKERS`. `--headed` and `--debug` also show the browser.

## Reports

All output is under `reports/` (git-ignored):

| Path                         | What it is                                                                                         |
| ---------------------------- | -------------------------------------------------------------------------------------------------- |
| `reports/allure-results/`    | raw Allure results, cleared at the start of each run (set `KEEP_ALLURE_RESULTS=true` to keep them) |
| `reports/allure-report/`     | the generated Allure report: `npm run report:allure` (generate and open)                           |
| `reports/playwright-report/` | Playwright HTML report: `npm run report:playwright`                                                |
| `reports/test-results/`      | videos, traces and screenshots                                                                     |

- `npm run report:allure:generate` builds `reports/allure-report/index.html` as **one self-contained file**
  (see `allurerc.mjs`), so it opens straight from disk.
- Each test shows its steps and the entered test data. On failure it also shows a screenshot, the video, the
  page's accessibility snapshot and the trace. Set `VIDEO_MODE=on` to record every test.
- Failures are grouped into categories: did not move on, review page does not match, missing secret,
  timeouts and assertion failures.

## What the end-to-end test covers

`tests/e2e/scholarship-application.spec.ts` follows the journey step by step (one `test.step` each):

1. Register a new user (a unique e-mail per run).
2. Begin a new application for the program.
3. Page 1: fill the required fields and add a contributor.
4. Page 2: with one activity, Next is refused: the "at least 2 entries" message is shown and the page stays
   where it is. Then the rest are added (4 in total).
5. Page 3: fill in the form and upload the school transcript.
6. Page 4: each essay type shows an essay box; then only **School** and **Other** are chosen and both essays
   written (the live page has no "Animals" option, so the animals essay goes under "Other").
7. Review page: every page is listed with an Edit link, nothing is unanswered, and **every answer is shown on
   its own question's row**, including each repeating entry (activities, contributor). Answers are compared
   with the test data.
8. Submit, capture the application URL and return to it. The applications list counts the application as
   submitted ("Submitted (1)", "In Progress (0)").
9. The submitted application is read-only: Submit is disabled and no Edit link remains. Each application page
   is also opened directly by its address, and every input and every add, edit, delete or upload action on it
   is disabled.

`tests/smoke/landing.spec.ts` is the quick smoke check of the landing page.

## Project structure

The project has two top-level folders. `src/` holds the framework code, and `tests/` holds the specs and
their static inputs.

```text
mykaleidoscope-automation-ts/
├── src/
│   ├── config/           settings, secrets, environment, global setup
│   ├── data/             generated test data
│   ├── fixtures/         Playwright fixtures
│   ├── helpers/          shared utilities
│   └── pages/            page objects
│       └── components/   reusable UI parts
├── tests/
│   ├── e2e/              end-to-end specs
│   ├── smoke/            smoke specs
│   └── data/             static test inputs
├── playwright.config.ts
├── allurerc.mjs
├── tsconfig.json
├── package.json
└── .env.example
```

### `src/`: framework

| Folder              | Files                                                                                 | Purpose                                                                                     |
| ------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `config/`           | `env.ts`                                                                              | Settings from environment variables or `.env`                                               |
|                     | `secrets.ts`                                                                          | Password lookup (`<ENV>_APPLICANT_PASSWORD`, then `APPLICANT_PASSWORD`)                     |
|                     | `environmentData.ts`                                                                  | The active environment's URLs                                                               |
|                     | `globalSetup.ts`                                                                      | Clears old Allure results before a run                                                      |
| `data/`             | `applicantData.ts`                                                                    | Typed test data, generated fresh and unique for each test                                   |
| `fixtures/`         | `test.ts`                                                                             | Creates the page objects and data for each test, and adds Allure labels and failure details |
| `helpers/`          | `answerLedger.ts`                                                                     | Records what was entered, so the review page can be checked against it                      |
|                     | `text.ts`                                                                             | Small text helpers for locators and assertions                                              |
| `pages/`            | `basePage.ts`                                                                         | Base class: retries a navigating click until the page moves on, types secrets safely        |
|                     | `applicationPage.ts`                                                                  | Base class for the application pages: heading, Next Page                                    |
|                     | `landingPage.ts`, `signInPage.ts`, `registrationPage.ts`                              | Landing, sign-in and registration                                                           |
|                     | `applicantInfoPage.ts`, `extracurricularPage.ts`, `highSchoolPage.ts`, `essayPage.ts` | Application pages 1 to 4                                                                    |
|                     | `reviewPage.ts`                                                                       | Review, submit, read-only state                                                             |
|                     | `applicationsPage.ts`                                                                 | The applicant's applications list and its status counts                                     |
| `pages/components/` | `formField.ts`                                                                        | One labelled input: fill it, choose from a dropdown, pick a date                            |

### `tests/`: specs and test inputs

| Folder   | Files                              | Purpose                                           |
| -------- | ---------------------------------- | ------------------------------------------------- |
| `e2e/`   | `scholarship-application.spec.ts`  | The full applicant journey (`@e2e`)               |
| `smoke/` | `landing.spec.ts`                  | Landing page check, no password needed (`@smoke`) |
| `data/`  | `environments.json`                | URLs for each environment (no secrets)            |
|          | `uploads/My-School-Transcript.pdf` | The transcript file used by the upload step       |

### Conventions

- **Layering.** A spec calls page objects, and page objects call Playwright. Specs describe user actions and
  hold the assertions. Page objects hold the locators and the actions.
- **Locators.** Only Playwright's native locators are used (`getByRole`, `getByLabel`, `getByText`). They are
  defined in the page objects, with no CSS, no XPath and no separate locator files.
- **Isolation.** Fixtures give each test its own page objects, applicant and ledger, so tests share no state.
- **Test data.** Dynamic data is generated in `src/data/`. Static inputs (URLs and upload files) are in
  `tests/data/`.
- **Waiting.** Playwright's auto-waiting and web-first assertions handle timing, with no fixed sleeps.

## Observations about the application

- The essay options are Cars, School and Other. There is no "Animals" option.
- The GPA field accepts whole numbers; the test data uses whole numbers from 1 to 4.
- Country is not tied to the phone number or the state: they accept any combination.
- The test checks that each added extracurricular activity is listed exactly once on the review page.

## Possible extensions

- Negative registration cases (weak password, existing e-mail) and per-field validation checks.
- Running in Firefox and WebKit through `BROWSER`.
- Cross-page checks: use Edit from the review page and confirm the changed answer is shown.
- API clean-up of the accounts the runs create.
- A CI pipeline that runs `npm run test:smoke` on every change and the e2e test on a schedule, publishing the
  Allure report.
