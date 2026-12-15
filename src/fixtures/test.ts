import * as allure from 'allure-js-commons';
import { test as base } from '@playwright/test';
import { EnvironmentData } from '../config/environmentData';
import { ApplicantData, createApplicantData } from '../data/applicantData';
import { ApplicantInfoPage } from '../pages/applicantInfoPage';
import { ApplicationsPage } from '../pages/applicationsPage';
import { EssayPage } from '../pages/essayPage';
import { ExtracurricularPage } from '../pages/extracurricularPage';
import { HighSchoolPage } from '../pages/highSchoolPage';
import { LandingPage } from '../pages/landingPage';
import { RegistrationPage } from '../pages/registrationPage';
import { ReviewPage } from '../pages/reviewPage';
import { SignInPage } from '../pages/signInPage';
import { ApplicationLedger } from '../helpers/answerLedger';

interface Fixtures {
  environment: EnvironmentData;
  /** Fresh per test: a unique applicant, so runs never depend on each other. */
  applicant: ApplicantData;
  /** What was entered during the application, for the review check. */
  ledger: ApplicationLedger;
  landingPage: LandingPage;
  signInPage: SignInPage;
  registrationPage: RegistrationPage;
  applicantInfoPage: ApplicantInfoPage;
  extracurricularPage: ExtracurricularPage;
  highSchoolPage: HighSchoolPage;
  essayPage: EssayPage;
  reviewPage: ReviewPage;
  applicationsPage: ApplicationsPage;
  /** Auto fixture: Allure labels before each test, diagnostics and test data after it. */
  reporting: void;
}

/**
 * Playwright fixtures: every test gets its own browser context and page (closed by Playwright, with video
 * and trace saved by config), its own generated data, and the page objects wired to them.
 */
export const test = base.extend<Fixtures>({
  environment: async ({}, use) => {
    await use(new EnvironmentData());
  },
  applicant: async ({ environment }, use) => {
    await use(createApplicantData(environment.applicantEmailDomain));
  },
  ledger: async ({}, use) => {
    await use(new ApplicationLedger());
  },

  landingPage: async ({ page, environment }, use) => {
    await use(new LandingPage(page, environment));
  },
  signInPage: async ({ page }, use) => {
    await use(new SignInPage(page));
  },
  registrationPage: async ({ page, environment }, use) => {
    await use(new RegistrationPage(page, environment));
  },
  applicantInfoPage: async ({ page, ledger }, use) => {
    await use(new ApplicantInfoPage(page, ledger));
  },
  extracurricularPage: async ({ page, ledger }, use) => {
    await use(new ExtracurricularPage(page, ledger));
  },
  highSchoolPage: async ({ page, ledger }, use) => {
    await use(new HighSchoolPage(page, ledger));
  },
  essayPage: async ({ page, ledger }, use) => {
    await use(new EssayPage(page, ledger));
  },
  applicationsPage: async ({ page }, use) => {
    await use(new ApplicationsPage(page));
  },
  reviewPage: async ({ page, ledger }, use) => {
    await use(new ReviewPage(page, ledger));
  },

  reporting: [
    async ({ page, environment, applicant, ledger }, use, testInfo) => {
      // Allure "Behaviors" tree: Epic > Feature (the describe block) > Story (the test).
      await allure.epic('Kaleidoscope Applicant Portal');
      await allure.feature(
        testInfo.titlePath.length > 2 ? testInfo.titlePath[testInfo.titlePath.length - 2] : 'Kaleidoscope',
      );
      await allure.story(testInfo.title);
      await allure.severity(testInfo.tags.includes('@e2e') ? 'critical' : 'normal');
      await allure.parameter('environment', environment.environment);
      await allure.parameter('uniqueNumber', applicant.uniqueNumber);
      console.log(`[${testInfo.title}] ${environment.toString()} uniqueNumber=${applicant.uniqueNumber}`);

      await use();

      if (testInfo.status !== testInfo.expectedStatus) {
        // The page's accessibility tree shows what the user could see and do when the test failed.
        const snapshot = await page
          .locator('body')
          .ariaSnapshot({ timeout: 5_000 })
          .catch((error: Error) => `(snapshot unavailable: ${error.message.split('\n')[0]})`);
        await testInfo.attach('Page at the time of failure', {
          body: `URL: ${page.url()}\n\n${snapshot}`,
          contentType: 'text/plain',
        });
      }
      await testInfo.attach('Test data', {
        body: JSON.stringify(
          { uniqueNumber: applicant.uniqueNumber, applicantEmail: applicant.registration.email, ...ledger.summary() },
          null,
          2,
        ),
        contentType: 'application/json',
      });
    },
    { auto: true },
  ],
});

export { expect } from '@playwright/test';
