import { CHANNELS, CONSENT_FIELD_ID } from '../constants.js';

/**
 * Trims text cleanly at a word boundary so generated copy stays within channel limits.
 */
function fitText(text, maxLength) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) return clean;
  const sliced = clean.slice(0, maxLength);
  const lastSpace = sliced.lastIndexOf(' ');
  const trimmed = lastSpace > Math.floor(maxLength * 0.6) ? sliced.slice(0, lastSpace) : sliced;
  return trimmed.replace(/[,:;.\-–—\s]+$/, '');
}

function shortProgramName(program) {
  const clean = String(program || 'Program').trim();
  if (clean.length <= 16) return clean;
  return clean
    .replace(/\bMaster of Science in\b/i, 'MS')
    .replace(/\bMaster of Business Administration\b/i, 'MBA')
    .replace(/\bBachelor of Science in\b/i, 'BS')
    .replace(/\bCertificate in\b/i, 'Cert.')
    .slice(0, 16)
    .trim();
}

function formatReadableDate(dateTime) {
  if (!dateTime) return 'upcoming date';
  const parsed = new Date(dateTime);
  if (Number.isNaN(parsed.getTime())) return String(dateTime);
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatReadableDateTime(dateTime) {
  if (!dateTime) return 'Date and time to be announced';
  const parsed = new Date(dateTime);
  if (Number.isNaN(parsed.getTime())) return String(dateTime);
  return parsed.toLocaleString('en-US', {
    weekday: 'short',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function estimateRegs(budget, costPerReg) {
  const safeBudget = Number(budget) || 0;
  const safeCpr = Number(costPerReg) || 1;
  return Math.max(0, Math.round(safeBudget / safeCpr));
}

function pickVariant(variants, seed = 0) {
  const idx = Math.abs(Number(seed) || 0) % variants.length;
  return variants[idx];
}

/**
 * Offline template implementation of the generator interface.
 * Works out of the box with no API keys required.
 */
export function createTemplateGenerator() {
  return {
    providerName: 'template',

    async generateRecommendations(brief) {
      const paidBudget = Math.max(0, Number(brief.paidBudget) || 0);
      const isSeniorProgram = /mba|executive|ms|master|grad|graduate|data/i.test(brief.program || '');
      const eventLower = (brief.eventType || 'event').toLowerCase();

      // Slight budget weighting depending on program type so recommendations feel brief-aware.
      const shares = isSeniorProgram
        ? { google_search: 0.30, linkedin: 0.28, meta: 0.24, retargeting: 0.18 }
        : { google_search: 0.30, meta: 0.34, retargeting: 0.20, linkedin: 0.16 };

      const reasons = {
        google_search: `Captures high-intent prospects actively searching for "${brief.program}" programs and online ${eventLower}s.`,
        meta: `Reaches ${brief.audience.toLowerCase()} with quick visual storytelling and low friction to register on mobile.`,
        linkedin: `Strong fit for ${brief.program} — targets prospects by job title, years of experience, and industry.`,
        retargeting: `Brings back people who visited Connected University’s ${brief.program} page in the last 30 days without signing up.`,
        email: `Warm, fast wins from existing inquiries who already asked for info about Connected University.`,
        organic: `Builds credibility through faculty posts, alumni stories, and university social feeds with minimal spend.`,
      };

      const audiences = {
        google_search: `Active searchers looking for ${brief.program} info and upcoming ${eventLower}s`,
        meta: brief.audience,
        linkedin: `Working professionals matching: ${brief.audience}`,
        retargeting: `Recent ${brief.program} site visitors and past event registrants`,
        email: `Connected University inquiry list & incomplete applicants`,
        organic: `University followers, alumni networks, and prospective student groups`,
      };

      const order = ['google_search', 'meta', 'linkedin', 'retargeting', 'email', 'organic'];
      let allocatedPaid = 0;
      const paidKeys = ['google_search', 'meta', 'linkedin', 'retargeting'];

      return order.map((channelId, index) => {
        const meta = CHANNELS[channelId];
        let budget = 0;

        if (meta.kind === 'paid') {
          if (channelId === paidKeys[paidKeys.length - 1]) {
            budget = Math.max(0, paidBudget - allocatedPaid);
          } else {
            budget = Math.round((paidBudget * shares[channelId]) / 50) * 50;
            if (budget > paidBudget - allocatedPaid) budget = Math.max(0, paidBudget - allocatedPaid);
            allocatedPaid += budget;
          }
        } else {
          budget = meta.defaultBudget;
        }

        return {
          id: `opt-${channelId}`,
          channelId,
          channelName: meta.name,
          shortName: meta.shortName,
          kind: meta.kind,
          audience: audiences[channelId],
          reason: reasons[channelId],
          costPerReg: meta.costPerReg,
          budget,
          estimatedRegistrations: estimateRegs(budget, meta.costPerReg),
          selected: index < 5, // Pre-select top 5 options so user can review & adjust.
        };
      });
    },

    async generateAdDraft(brief, option, seed = 0) {
      const shortProg = shortProgramName(brief.program);
      const shortDate = formatReadableDate(brief.dateTime);
      const eventType = brief.eventType || 'Webinar';

      if (option.channelId === 'google_search') {
        const variants = [
          {
            headline: fitText(`${shortProg} ${eventType}`, 30),
            description: fitText(
              `Join Connected University on ${shortDate}. Meet faculty, explore curriculum & ask questions.`,
              90
            ),
            cta: 'Register Free',
          },
          {
            headline: fitText(`Connected U ${shortProg}`, 30),
            description: fitText(
              `Live ${eventType.toLowerCase()} for ${shortProg} prospects on ${shortDate}. Save your virtual seat today.`,
              90
            ),
            cta: 'Save My Spot',
          },
          {
            headline: fitText(`Explore Our ${shortProg}`, 30),
            description: fitText(
              `Learn admissions steps, course format & student support at our ${shortDate} ${eventType.toLowerCase()}.`,
              90
            ),
            cta: 'Learn More',
          },
        ];
        return pickVariant(variants, seed);
      }

      if (option.channelId === 'meta') {
        const variants = [
          {
            headline: fitText(`${shortProg} ${eventType} · ${shortDate}`, 40),
            primaryText: fitText(
              `Thinking about ${brief.program}? Join our free ${eventType.toLowerCase()} on ${shortDate} to chat with faculty and current students.`,
              125
            ),
            cta: 'Reserve Seat',
          },
          {
            headline: fitText(`Meet the ${shortProg} Team`, 40),
            primaryText: fitText(
              `Get real answers on flexible courses, deadlines, and tuition at Connected University’s upcoming ${eventType.toLowerCase()}.`,
              125
            ),
            cta: 'Sign Up Free',
          },
          {
            headline: fitText(`Your Next Step in ${shortProg}`, 40),
            primaryText: fitText(
              `Skip the brochure guesswork. Hear straight from faculty and alumni on ${shortDate}. Registration takes under a minute.`,
              125
            ),
            cta: 'Register Now',
          },
        ];
        return pickVariant(variants, seed);
      }

      if (option.channelId === 'linkedin') {
        const variants = [
          {
            headline: fitText(`Connected University: ${brief.program} ${eventType}`, 70),
            primaryText: fitText(
              `Built for ${brief.audience.toLowerCase()}. Join our ${shortDate} session to review curriculum, flexibility, and the admissions timeline.`,
              150
            ),
            cta: 'Register',
          },
          {
            headline: fitText(`Inside Our ${brief.program} — Live Faculty Q&A`, 70),
            primaryText: fitText(
              `Considering graduate study alongside work? Hear how Connected University structures classes, mentorship, and student support.`,
              150
            ),
            cta: 'Save Your Seat',
          },
          {
            headline: fitText(`Plan Your Move: ${brief.program} ${eventType}`, 70),
            primaryText: fitText(
              `Bring your questions for admissions advisors and program directors on ${shortDate}. Practical details, no sales pitch.`,
              150
            ),
            cta: 'RSVP Today',
          },
        ];
        return pickVariant(variants, seed);
      }

      if (option.channelId === 'retargeting') {
        const variants = [
          {
            headline: fitText(`Still exploring ${shortProg}?`, 40),
            primaryText: fitText(
              `Join our ${shortDate} ${eventType.toLowerCase()} for live Q&A with faculty and advisors before deadlines arrive.`,
              100
            ),
            cta: 'Finish RSVP',
          },
          {
            headline: fitText(`Questions on ${shortProg}?`, 40),
            primaryText: fitText(
              `You checked out Connected University — now hear directly from the program team on ${shortDate}.`,
              100
            ),
            cta: 'Join Session',
          },
          {
            headline: fitText(`Save a spot for ${shortDate}`, 40),
            primaryText: fitText(
              `Our ${shortProg} ${eventType.toLowerCase()} is coming up soon. Reserve your spot in 30 seconds.`,
              100
            ),
            cta: 'Register',
          },
        ];
        return pickVariant(variants, seed);
      }

      if (option.channelId === 'email') {
        const variants = [
          {
            subject: fitText(`You're invited: ${brief.program} ${eventType} (${shortDate})`, 60),
            body: fitText(
              `Hi there,\n\nSince you recently expressed interest in Connected University, we wanted to invite you to "${brief.title}" on ${formatReadableDateTime(brief.dateTime)}.\n\nDuring this session, faculty and admissions advisors will walk through the curriculum, flexible schedule, and application tips — with plenty of time for live Q&A.\n\nWarmly,\nConnected University Enrollment Team`,
              350
            ),
            cta: 'Save My Seat',
          },
          {
            subject: fitText(`Meet ${brief.program} faculty live on ${shortDate}`, 60),
            body: fitText(
              `Hello,\n\nEvaluating grad programs takes real conversation, not just web pages. Join our ${eventType.toLowerCase()} on ${formatReadableDateTime(brief.dateTime)} to hear how our ${brief.program} works week-to-week and what admissions looks for.\n\nHope to see you there,\nConnected University Admissions`,
              350
            ),
            cta: 'Register Now',
          },
        ];
        return pickVariant(variants, seed);
      }

      // Organic social
      const variants = [
        {
          headline: fitText(`Upcoming ${eventType}: ${brief.program}`, 80),
          body: fitText(
            `Curious what studying ${brief.program} at Connected University really looks like? Join us on ${shortDate} for a candid chat with faculty, alumni, and admissions advisors. Link in bio to RSVP.`,
            280
          ),
          cta: 'RSVP Link',
        },
        {
          headline: fitText(`Ask us anything about ${brief.program}`, 80),
          body: fitText(
            `Courses, weekly time commitment, tuition planning, and application tips — we're covering it all live on ${shortDate}. Bring your toughest questions!`,
            280
          ),
          cta: 'Save Your Spot',
        },
      ];
      return pickVariant(variants, seed);
    },

    async generateLandingPage(brief, seed = 0) {
      const dateLabel = formatReadableDateTime(brief.dateTime);
      const variants = [
        {
          headline: fitText(brief.title, 80),
          subheadline: fitText(
            `Join Connected University on ${dateLabel} to explore the ${brief.program}, meet faculty, and get clear answers on admissions and flexibility.`,
            180
          ),
          highlights: [
            `Overview of the ${brief.program} curriculum and capstone projects`,
            'Live Q&A with faculty, current students, and enrollment advisors',
            'Clear walkthrough of application materials, deadlines, and tuition options',
          ],
          scheduleNote: dateLabel,
          cta: 'Save Your Spot',
        },
        {
          headline: fitText(`${brief.program}: Live ${brief.eventType} & Q&A`, 80),
          subheadline: fitText(
            `Designed for ${brief.audience.toLowerCase()}. Hear what the learning experience looks like day-to-day at Connected University.`,
            180
          ),
          highlights: [
            'Sample course schedule built around real work and life commitments',
            'Honest perspectives from recent alumni and program leadership',
            'Step-by-step admissions timeline and fee waiver details for attendees',
          ],
          scheduleNote: dateLabel,
          cta: 'Register Free',
        },
      ];
      return pickVariant(variants, seed);
    },

    async generateRegistrationForm(brief, seed = 0) {
      const variants = [
        {
          title: fitText(`Register for ${brief.program} ${brief.eventType}`, 80),
          submitLabel: 'Complete Registration',
          fields: [
            { id: 'full_name', label: 'Full name', type: 'text', required: true, enabled: true },
            { id: 'email', label: 'Email address', type: 'email', required: true, enabled: true },
            { id: 'phone', label: 'Mobile number (optional)', type: 'tel', required: false, enabled: true },
            { id: 'intended_term', label: 'Intended start term', type: 'select', required: true, enabled: true },
            {
              id: CONSENT_FIELD_ID,
              label: 'Email consent: I agree to receive event reminders and admissions updates from Connected University.',
              type: 'consent',
              required: true,
              enabled: true,
            },
          ],
        },
        {
          title: fitText(`Reserve Your Seat — ${brief.program}`, 80),
          submitLabel: 'Save My Seat',
          fields: [
            { id: 'full_name', label: 'First & last name', type: 'text', required: true, enabled: true },
            { id: 'email', label: 'Email address', type: 'email', required: true, enabled: true },
            { id: 'work_experience', label: 'Years of work experience', type: 'select', required: false, enabled: true },
            { id: 'intended_term', label: 'Target enrollment term', type: 'select', required: true, enabled: true },
            {
              id: CONSENT_FIELD_ID,
              label: 'Email consent: Yes, send me reminders for this event and Connected University program updates.',
              type: 'consent',
              required: true,
              enabled: true,
            },
          ],
        },
      ];
      return pickVariant(variants, seed);
    },
  };
}
