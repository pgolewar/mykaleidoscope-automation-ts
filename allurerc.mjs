import { defineConfig } from 'allure';

// Allure 3 report configuration. Results come from reports/allure-results.
export default defineConfig({
  name: 'Kaleidoscope Applicant Application',
  output: './reports/allure-report',
  plugins: {
    awesome: {
      options: {
        singleFile: true,
        reportLanguage: 'en',
        reportName: 'Kaleidoscope Applicant Application',
      },
    },
  },
});
