# EDMO 360 Campaign Planner (Connected University)

A lightweight campaign planner built for the **EDMO 360 SDE Intern Assignment**. A Marketing team member can turn an event brief into a channel budget plan, review generated ad copy + landing page + registration form drafts, pass server-side compliance checks, and launch campaigns (simulated) with a full audit trail.

All data in this project is fictional and uses `@example.edu` addresses (`Connected University`).

---

## Setup (3 commands)

```bash
npm install
npm test
npm run dev
```

Open `http://localhost:3000`.  
Optional: copy `.env.example` to `.env.local` if you want to switch from the offline template generator to an OpenAI-compatible LLM (`GENERATOR_PROVIDER=llm` + `OPENAI_API_KEY`). No API key is needed to run the app or tests.

To build for production:
```bash
npm run build
```

---

## Demo Roles

Use the **Demo role** dropdown in the top bar to test access control:

| User | Email | Role | Access |
| --- | --- | --- | --- |
| Maya Patel | `maya.patel@example.edu` | Marketing | Full planner access + APIs |
| Jordan Lee | `jordan.lee@example.edu` | Admissions Advisor | Blocked in both UI and API (`403 Forbidden`) |

---

## Architecture Sketch

```text
Browser UI (Next.js App Router + React + Tailwind)
  ├── BriefStep -> RecommendationsStep -> DraftsStep -> LaunchStep
  └── AuditDrawer + Demo Role Switcher
          │
          ▼  (HTTP JSON + httpOnly session cookie)
API Routes (app/api/*)
  ├── /api/auth                          GET/POST demo session cookie
  ├── /api/campaigns                     GET list, POST create brief + recommendations
  ├── /api/campaigns/[id]                GET detail, DELETE remove
  ├── /api/campaigns/[id]/plan           PATCH budgets/toggles, POST approve plan + draft assets
  ├── /api/campaigns/[id]/assets/[aid]   PATCH edit (resets to draft), POST approve | regenerate
  ├── /api/campaigns/[id]/launch         POST simulated launch (all assets must be approved)
  └── /api/audit                         GET audit trail
          │
          ├── lib/auth.js                requireMarketing() -> 401 or 403
          ├── lib/checks.js              char limits, admission/outcome promises, email consent
          ├── lib/workflow.js            pure plan math, edit/approve/launch gates
          ├── lib/generator/             single interface -> template.js (offline) | llm.js (optional)
          └── lib/store.js               JSON file store (data/store.json locally, /tmp on Vercel)
```

---

## Data Model

Stored in a single readable JSON file (`campaigns` + `auditLogs`):

- **Campaign**
  - `id`, `status` (`plan_review` | `draft_review` | `launched`), `generatorProvider`
  - `brief`: `{ eventType, program, title, dateTime, audience, registrationGoal, paidBudget }`
  - `recommendations[]`: `{ id, channelId, channelName, kind, audience, reason, costPerReg, budget, estimatedRegistrations, selected }`
  - `planApprovedAt`, `planApprovedBy`
  - `assets[]`: `{ id, assetType ('ad'|'landing_page'|'registration_form'), channelId, title, status ('draft'|'approved'), seed, content, checks, approvedBy, approvedAt }`
  - `launch`: `{ launchedAt, launchedBy, landingPageUrl, registrationFormUrl, channelsLive[], totalBudget, totalEstimatedRegistrations }`
- **AuditLog**
  - `{ id, campaignId, campaignTitle, userName, userEmail, userRole, action, summary, timestamp }`

---

## Key Decisions

1. **Easy-to-follow stack (Next.js App Router + plain JS + Tailwind):** One repo, one `npm run dev`, zero CORS issues, and easy to deploy on Vercel. Plain JavaScript keeps the code approachable to read and explain line by line.
2. **Pure business logic in `lib/`:** Checks (`checks.js`), workflow gates (`workflow.js`), and role guards (`auth.js`) live outside React components and route handlers so they can be reused on the server and tested directly with Node's built-in test runner (`node --test`) without extra test libraries.
3. **Server-side enforcement first:**
   - Every `/api/campaigns*` and `/api/audit` route runs `requireMarketing()` and returns `401` (unauthenticated) or `403` (Admissions Advisor).
   - Approving an asset re-runs `runAssetChecks()` on the server and returns `400` with detailed issues if copy exceeds limits (e.g. Google headline > 30, description > 90), promises admission/outcomes, or removes email consent.
   - Editing an already-approved asset resets its status to `draft`, so changed copy cannot slip through without re-approval.
   - Launching re-checks every single asset on the server before marking anything live.
4. **One generator interface, two implementations:** `lib/generator/index.js` chooses between `template.js` (offline default with multiple variants per channel so Regenerate produces new copy) and `llm.js` (optional OpenAI-compatible `fetch` call reading `OPENAI_API_KEY` from env vars).
5. **Zero-config JSON file store:** Data survives page reloads immediately without needing Docker or a cloud database. Writes use a temp file + rename to avoid corrupting JSON. On read-only serverless environments like Vercel, it automatically falls back to `/tmp/edmo-360-store.json`.

---

## What I Would Build Next

- **Real database:** Swap `lib/store.js` for Postgres / Supabase so data persists durably across serverless cold starts on Vercel and supports concurrent editors.
- **Real auth:** Replace the demo role cookie switcher with proper SSO / OAuth (NextAuth or Clerk) tied to university `@example.edu` accounts and hashed server-side sessions.
- **Live ad & CRM integrations:** Push approved assets to Meta, Google Ads, LinkedIn, and the university CRM instead of simulated IDs.
- **Natural-language chat panel (stretch goal):** Parse plain-English prompts like *"Plan a webinar for the Online MBA on Jan 14 with $4,000"* into the exact same API flow, with explicit confirm buttons before any approval or launch.
- **Richer compliance rules:** Channel-specific ad previews, custom university brand glossary checks, and side-by-side diff view between edits.

---

## How AI Coding Tools Were Used

I used an AI coding assistant to speed up scaffolding the Next.js layout, drafting initial template copy variants, and structuring the Tailwind styling and test cases. I kept the architecture intentionally simple (plain JS, clear `lib/` modules, built-in `node:test`, zero unnecessary dependencies) and reviewed the server-side role checks, compliance regexes, approval reset logic, and test suite so I can walk through every file in the review call.
