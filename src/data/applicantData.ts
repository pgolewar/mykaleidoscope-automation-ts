import { randomInt } from 'crypto';

/**
 * Test data for one run. Everything is generated fresh per test, so a run never depends on an account or
 * values left behind by an earlier run, and parallel runs cannot clash. The applicant password is not
 * part of this data: it comes from the environment (see src/config/secrets.ts).
 */

const FIRST_NAMES = [
  'Maya',
  'Liam',
  'Ava',
  'Noah',
  'Zara',
  'Ethan',
  'Priya',
  'Lucas',
  'Amara',
  'Mateo',
  'Hana',
  'Owen',
];
const LAST_NAMES = [
  'Okafor',
  'Lindqvist',
  'Moreno',
  'Patel',
  'Nakamura',
  'Fischer',
  'Adeyemi',
  'Kowalski',
  'Haddad',
  'Brennan',
];
const STREETS = ['Maple Avenue', 'Oak Street', 'Cedar Lane', 'Willow Drive', 'Elm Court', 'Birch Road', 'Pine Terrace'];
const CITIES = ['Riverton', 'Lakewood', 'Fairview', 'Brookfield', 'Georgetown', 'Clayton', 'Ashland', 'Milton'];
const US_STATES = [
  'Arizona',
  'California',
  'Colorado',
  'Florida',
  'Georgia',
  'Illinois',
  'Maryland',
  'Michigan',
  'Minnesota',
  'Nevada',
  'New Jersey',
  'North Carolina',
  'Ohio',
  'Oregon',
  'Pennsylvania',
  'Texas',
  'Utah',
  'Virginia',
  'Washington',
];

const pick = <T>(list: readonly T[]): T => list[randomInt(list.length)];

/** The essay types the application offers, in the order the page lists them. */
export const ESSAY_TYPES = ['Cars', 'School', 'Other'] as const;
export type EssayType = (typeof ESSAY_TYPES)[number];

export interface Registration {
  email: string;
  firstName: string;
  lastName: string;
  /** Ten digits; the form adds the +1 country prefix. */
  phone: string;
}

export interface Address {
  street: string;
  city: string;
  state: string;
  zip: string;
  /** Must be the exact option text, e.g. "United States of America". */
  country: string;
}

export interface Contributor {
  firstName: string;
  lastName: string;
  email: string;
  message: string;
}

export interface Activity {
  name: string;
  yearsInvolved: string;
  leadershipRoles: string;
  description: string;
}

export interface HighSchool {
  street: string;
  city: string;
  state: string;
  zip: string;
  /** A whole number from 1 to 4: the field does not accept decimals. */
  gpa: string;
}

export interface ApplicantData {
  /** 10-digit number unique to this run; embedded in generated text so entries can be told apart. */
  uniqueNumber: string;
  registration: Registration;
  address: Address;
  contributor: Contributor;
  /** Four activities: the first is used alone to prove at least two are required. */
  activities: Activity[];
  highSchool: HighSchool;
  /** Transcript file name inside tests/data/uploads. */
  transcriptFile: string;
  /** The live page offers no "Animals" option, so the animals essay is written under "Other". */
  essays: Record<Exclude<EssayType, 'Cars'>, string>;
}

export function createApplicantData(emailDomain: string): ApplicantData {
  const uniqueNumber = String(randomInt(1_000_000_000, 9_999_999_999));
  const years = () => String(randomInt(1, 5));
  const street = () => `${randomInt(10, 9999)} ${pick(STREETS)}`;

  return {
    uniqueNumber,
    registration: {
      email: `kaleidoscope.sdet.${uniqueNumber}@${emailDomain}`,
      firstName: pick(FIRST_NAMES),
      lastName: pick(LAST_NAMES),
      // 201-555-01xx is a fictional range that is still a valid US number format.
      phone: `20155501${String(randomInt(100)).padStart(2, '0')}`,
    },
    address: {
      street: street(),
      city: pick(CITIES),
      state: pick(US_STATES),
      zip: String(randomInt(10_000, 99_999)),
      country: 'United States of America',
    },
    contributor: {
      firstName: pick(FIRST_NAMES),
      lastName: pick(LAST_NAMES),
      email: `contributor.${uniqueNumber}.${randomInt(1000, 9999)}@${emailDomain}`,
      message:
        'Hello, I am applying for the SDET Scholarship and would be grateful if you could support my ' +
        `application with a short recommendation. Reference ${uniqueNumber}.`,
    },
    activities: [
      {
        name: `Debate Club ${uniqueNumber}`,
        yearsInvolved: years(),
        leadershipRoles: `Team captain and regional finalist, run ${uniqueNumber}`,
        description: `Weekly debate practice and four regional tournaments each year, run ${uniqueNumber}`,
      },
      {
        name: `Robotics Team ${uniqueNumber}`,
        yearsInvolved: years(),
        leadershipRoles: `Lead programmer for the competition robot, ${uniqueNumber}`,
        description: `Built and programmed robots for the state robotics league, run ${uniqueNumber}`,
      },
      {
        name: `School Orchestra ${uniqueNumber}`,
        yearsInvolved: years(),
        leadershipRoles: `First violin and section leader, ${uniqueNumber}`,
        description: `Rehearsals twice a week and three public concerts per season, run ${uniqueNumber}`,
      },
      {
        name: `Community Volunteering ${uniqueNumber}`,
        yearsInvolved: years(),
        leadershipRoles: `Organiser of the monthly food drive, ${uniqueNumber}`,
        description: `Collected and distributed food for local families every month, run ${uniqueNumber}`,
      },
    ],
    highSchool: {
      street: street(),
      city: pick(CITIES),
      state: pick(US_STATES),
      zip: String(randomInt(10_000, 99_999)),
      // The GPA field accepts whole numbers only (it drops anything after a decimal point).
      gpa: String(randomInt(1, 5)),
    },
    transcriptFile: 'My-School-Transcript.pdf',
    essays: {
      School:
        'My school gave me a love of learning through its science club and supportive teachers, and this ' +
        `scholarship would help me continue that journey. Run ${uniqueNumber}.`,
      Other:
        'Animals have always fascinated me; volunteering at the local animal shelter taught me patience, ' +
        `responsibility and the value of caring for others. Run ${uniqueNumber}.`,
    },
  };
}
