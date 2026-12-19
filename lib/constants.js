export const USERS = [
  {
    id: 'user-marketing',
    name: 'Maya Patel',
    email: 'maya.patel@example.edu',
    role: 'marketing',
    title: 'Director of Enrollment Marketing',
  },
  {
    id: 'user-admissions',
    name: 'Jordan Lee',
    email: 'jordan.lee@example.edu',
    role: 'admissions',
    title: 'Senior Admissions Advisor',
  },
];

export const DEFAULT_USER_ID = 'user-marketing';

export const EVENT_TYPES = [
  'Webinar',
  'Virtual Info Session',
  'Open House',
  'Campus Tour',
  'Admissions Workshop',
];

export const SAMPLE_BRIEFS = [
  {
    label: 'Online MBA Webinar',
    eventType: 'Webinar',
    program: 'Online MBA',
    title: 'Advance Your Career with Connected University’s Online MBA',
    dateTime: '2027-01-14T18:00',
    audience: 'Mid-career professionals (3–10 yrs experience) balancing full-time work',
    registrationGoal: 180,
    paidBudget: 4000,
  },
  {
    label: 'MS Data Science Info Session',
    eventType: 'Virtual Info Session',
    program: 'MS in Data Science',
    title: 'Inside the MS in Data Science: Curriculum, Projects & Faculty Q&A',
    dateTime: '2027-01-28T17:30',
    audience: 'Recent STEM grads and analysts looking to move into applied ML',
    registrationGoal: 120,
    paidBudget: 2800,
  },
];

/**
 * Channel settings used by both the recommender and the checks.
 * costPerReg is the estimated cost per event registration in USD.
 */
export const CHANNELS = {
  google_search: {
    id: 'google_search',
    name: 'Google Search',
    shortName: 'Google',
    kind: 'paid',
    costPerReg: 40,
    defaultShare: 0.32,
    limits: {
      headline: 30,
      description: 90,
    },
    description: 'High-intent prospects actively searching for degree programs.',
  },
  meta: {
    id: 'meta',
    name: 'Meta Ads (Instagram & Facebook)',
    shortName: 'Meta',
    kind: 'paid',
    costPerReg: 25,
    defaultShare: 0.28,
    limits: {
      headline: 40,
      primaryText: 125,
    },
    description: 'Visual discovery ads to build awareness and quick mobile sign-ups.',
  },
  linkedin: {
    id: 'linkedin',
    name: 'LinkedIn Ads',
    shortName: 'LinkedIn',
    kind: 'paid',
    costPerReg: 50,
    defaultShare: 0.25,
    limits: {
      headline: 70,
      primaryText: 150,
    },
    description: 'Role- and industry-targeted ads for working professionals.',
  },
  retargeting: {
    id: 'retargeting',
    name: 'Retargeting Display',
    shortName: 'Retargeting',
    kind: 'paid',
    costPerReg: 20,
    defaultShare: 0.15,
    limits: {
      headline: 40,
      primaryText: 100,
    },
    description: 'Brings back recent program-page visitors who have not registered yet.',
  },
  email: {
    id: 'email',
    name: 'Email Nurture',
    shortName: 'Email',
    kind: 'owned',
    costPerReg: 5,
    defaultBudget: 150,
    limits: {
      subject: 60,
      body: 350,
    },
    description: 'Dedicated invite to Connected University’s existing inquiry list.',
  },
  organic: {
    id: 'organic',
    name: 'Organic Social',
    shortName: 'Organic',
    kind: 'owned',
    costPerReg: 8,
    defaultBudget: 120,
    limits: {
      headline: 80,
      body: 280,
    },
    description: 'Posts across university social channels, alumni groups, and faculty feeds.',
  },
};

export const LANDING_PAGE_LIMITS = {
  headline: 80,
  subheadline: 180,
  cta: 32,
};

/**
 * Phrases that imply guaranteed admission or guaranteed career/academic outcomes.
 * Kept readable so the team can review and expand this list easily.
 */
export const BANNED_PROMISE_PATTERNS = [
  {
    label: 'guaranteed admission',
    regex: /\bguarante(e|ed|es|ing)\s+(your\s+)?(admission|admittance|acceptance|spot|seat|entry)\b/i,
  },
  {
    label: 'promise of admission',
    regex: /\b(we\s+)?promis(e|ed|es|ing)\s+(you\s+)?(admission|acceptance|a\s+spot|entry)\b/i,
  },
  {
    label: 'you will be admitted/accepted',
    regex: /\b(you\s+will|you'll|definitely|certainly|assured\s+to)\s+(be\s+)?(admitted|accepted|enrolled|hired|placed)\b/i,
  },
  {
    label: 'guaranteed job/placement/salary',
    regex: /\bguarante(e|ed|es|ing)\s+(a\s+|your\s+)?(job|employment|placement|career|promotion|salary|raise|income|outcome|outcomes|roi|scholarship|funding)\b/i,
  },
  {
    label: '100% acceptance or placement claim',
    regex: /\b100%\s+(acceptance|admission|admit|placement|job|hiring|employment|scholarship|success)\b/i,
  },
  {
    label: 'assured admission or outcome',
    regex: /\bassured\s+(admission|acceptance|placement|job|outcome|outcomes|salary|scholarship)\b/i,
  },
  {
    label: 'guaranteed degree/graduation',
    regex: /\bguarante(e|ed|es|ing)\s+(you\s+)?(graduation|degree|results)\b/i,
  },
  {
    label: 'automatic admission',
    regex: /\bautomatic\s+(admission|acceptance)\b/i,
  },
  {
    label: 'promise of job/salary/outcome',
    regex: /\bpromis(e|ed|es|ing)\s+(you\s+)?(a\s+|your\s+)?(job|placement|salary|outcome|outcomes|career|scholarship)\b/i,
  },
  {
    label: 'double your salary claim',
    regex: /\b(double|triple)\s+your\s+(salary|income|pay)\b/i,
  },
];

export const CONSENT_FIELD_ID = 'email_consent';
