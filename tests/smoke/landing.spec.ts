import { expect, test } from '../../src/fixtures/test';

test.describe('Scholarship landing page', { tag: '@smoke' }, () => {
  test('shows the program and its log-in call to action', async ({ landingPage }) => {
    await landingPage.open();

    await expect(landingPage.heading).toHaveText(/SDET Scholarship/);
    await expect(landingPage.logInToApplyButton).toBeEnabled();
  });
});
