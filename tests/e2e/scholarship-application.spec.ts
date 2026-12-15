import { ESSAY_TYPES } from '../../src/data/applicantData';
import { expect, test } from '../../src/fixtures/test';

test.describe('Scholarship application', { tag: ['@e2e', '@regression'] }, () => {
  test('a new applicant completes, submits and can no longer edit the application', async ({
    page,
    applicant,
    landingPage,
    signInPage,
    registrationPage,
    applicantInfoPage,
    extracurricularPage,
    highSchoolPage,
    essayPage,
    reviewPage,
    applicationsPage,
  }) => {
    await test.step('Register a new user', async () => {
      await landingPage.open();
      await landingPage.logInToApply();
      await expect(signInPage.heading).toBeVisible();
      await signInPage.continueWithEmail(applicant.registration.email);

      await expect(registrationPage.heading).toBeVisible();
      await expect(registrationPage.emailInput).toHaveValue(applicant.registration.email);
      await registrationPage.register(applicant.registration);
      await expect(page).not.toHaveURL(/signup/);
    });

    await test.step('Begin a new application for the program', async () => {
      // Registering from the program page opens a new application for that program straight away.
      await expect(page).toHaveURL(/\/application\//);
      await expect(applicantInfoPage.heading).toBeVisible();
    });

    await test.step('Page 1: fill in the required fields and add a contributor', async () => {
      await applicantInfoPage.expectPrefilledFrom(applicant.registration);
      // Adding a contributor saves the page and re-renders the form, which clears fields typed before it
      // (seen in a run: the contributor stayed, the address was empty). So the contributor comes first.
      await applicantInfoPage.addContributor(applicant.contributor);
      await applicantInfoPage.fillAddress(applicant.address);
      await applicantInfoPage.goToNextPage();
    });

    await test.step('Page 2: at least two extracurricular activities are required', async () => {
      const [first, ...others] = applicant.activities;
      await expect(extracurricularPage.heading).toHaveText('Extracurricular Activities');

      await extracurricularPage.addActivity(first);
      const pageUrl = page.url();
      await extracurricularPage.tryToContinue();
      await expect(extracurricularPage.minimumEntriesMessage).toBeVisible();
      // Refused: still on the same page, with the one activity kept.
      await expect(page, 'With one activity the application must not move on').toHaveURL(pageUrl);
      await expect(extracurricularPage.addedActivities).toHaveCount(1);

      for (const activity of others) {
        await extracurricularPage.addActivity(activity);
      }
      await expect(extracurricularPage.addedActivities).toHaveCount(applicant.activities.length);
      await extracurricularPage.goToNextPage();
    });

    await test.step('Page 3: fill in the form and upload the school transcript', async () => {
      await expect(highSchoolPage.heading).toHaveText('High School Information');
      await highSchoolPage.fillSchoolDetails(applicant.highSchool);
      await highSchoolPage.uploadTranscript(applicant.transcriptFile);
      await highSchoolPage.goToNextPage();
    });

    await test.step('Page 4: every essay type shows an essay box', async () => {
      await expect(essayPage.heading).toHaveText('Essay');
      for (const type of ESSAY_TYPES) {
        const boxesBefore = await essayPage.essayBoxes.count();

        await essayPage.essayTypeOption(type).check();
        await expect(essayPage.essayBox(type)).toBeVisible();
        await expect(essayPage.essayBoxes).toHaveCount(boxesBefore + 1);

        await essayPage.essayTypeOption(type).uncheck();
        await expect(essayPage.essayBoxes).toHaveCount(boxesBefore);
      }
    });

    await test.step('Page 4: select only School and Other, and write both essays', async () => {
      // The live page has no "Animals" option, so the animals essay is written under "Other".
      await essayPage.chooseOnly(['School', 'Other']);
      await expect(essayPage.essayBoxes).toHaveCount(2);
      await essayPage.writeEssays(applicant.essays);
      await essayPage.goToNextPage();
    });

    await test.step('Review page: every page and answer is shown as answered', async () => {
      await reviewPage.expectReadyToSubmit();
      await reviewPage.expectNothingUnanswered();
      await reviewPage.expectEnteredAnswersShown();
    });

    await test.step('Submit the application and return to it', async () => {
      const applicationUrl = reviewPage.rememberApplicationUrl();
      await reviewPage.submit();
      // The new applicant's only application is now counted as submitted, and none is left in progress.
      await expect(applicationsPage.heading).toBeVisible();
      await expect(applicationsPage.statusFilter('Submitted', 1)).toBeAttached();
      await expect(applicationsPage.statusFilter('In Progress', 0)).toBeAttached();
      await reviewPage.returnToApplication();
      await expect(page).toHaveURL(applicationUrl);
    });

    await test.step('The submitted application cannot be edited', async () => {
      await reviewPage.expectReadOnly();
      await reviewPage.expectEveryPageLocked();
    });
  });
});
