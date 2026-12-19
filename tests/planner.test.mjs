import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { checkMarketingAccess } from '../lib/auth.js';
import { runAssetChecks, hasEmailConsentField } from '../lib/checks.js';
import { USERS, CONSENT_FIELD_ID } from '../lib/constants.js';
import { createTemplateGenerator } from '../lib/generator/template.js';
import {
  applyAssetEdit,
  approveAsset,
  buildSimulatedLaunch,
  evaluateLaunchReadiness,
  summarizePlan,
  validateBrief,
} from '../lib/workflow.js';
import { appendAuditLog, listAuditLogs, saveCampaign, getCampaignById } from '../lib/store.js';

const marketingUser = USERS.find((u) => u.role === 'marketing');
const admissionsUser = USERS.find((u) => u.role === 'admissions');

const sampleBrief = {
  eventType: 'Webinar',
  program: 'Online MBA',
  title: 'Advance Your Career with Connected University Online MBA',
  dateTime: '2027-01-14T18:00',
  audience: 'Mid-career professionals balancing work and study',
  registrationGoal: 150,
  paidBudget: 4000,
};

test('blocks Google Search headline over 30 characters', () => {
  const asset = {
    assetType: 'ad',
    channelId: 'google_search',
    content: {
      headline: 'This headline is way longer than thirty characters',
      description: 'Join Connected University for a live webinar and meet faculty.',
      cta: 'Register',
    },
  };
  const result = runAssetChecks(asset);
  assert.equal(result.ok, false);
  assert.ok(result.issues.some((i) => i.code === 'char_limit' && i.field === 'headline'));
});

test('blocks Google Search description over 90 characters', () => {
  const asset = {
    assetType: 'ad',
    channelId: 'google_search',
    content: {
      headline: 'Online MBA Live Webinar',
      description:
        'Join Connected University on Jan 14 to explore our flexible curriculum, ask questions, meet current students, and learn admissions tips.',
      cta: 'Register',
    },
  };
  const result = runAssetChecks(asset);
  assert.equal(result.ok, false);
  assert.ok(result.issues.some((i) => i.code === 'char_limit' && i.field === 'description'));
});

test('allows valid Google Search ad copy within limits', () => {
  const asset = {
    assetType: 'ad',
    channelId: 'google_search',
    content: {
      headline: 'Online MBA Live Webinar',
      description: 'Join Connected University on Jan 14 to meet faculty and ask questions live.',
      cta: 'Register Free',
    },
  };
  const result = runAssetChecks(asset);
  assert.equal(result.ok, true);
  assert.equal(result.issues.length, 0);
});

test('blocks copy promising admission or guaranteed career outcomes', () => {
  const adAsset = {
    assetType: 'ad',
    channelId: 'meta',
    content: {
      headline: 'Guaranteed admission this spring',
      primaryText: 'Attend this webinar and we promise you a job after graduation.',
      cta: 'Sign Up',
    },
  };
  const adCheck = runAssetChecks(adAsset);
  assert.equal(adCheck.ok, false);
  assert.ok(adCheck.issues.filter((i) => i.code === 'prohibited_promise').length >= 2);

  const landingAsset = {
    assetType: 'landing_page',
    content: {
      headline: 'Online MBA Webinar',
      subheadline: 'Learn about our curriculum and flexible schedule.',
      highlights: ['100% placement across all graduates', 'Live Q&A with faculty'],
      cta: 'Save Seat',
    },
  };
  const landingCheck = runAssetChecks(landingAsset);
  assert.equal(landingCheck.ok, false);
  assert.ok(landingCheck.issues.some((i) => i.code === 'prohibited_promise'));
});

test('blocks registration form without an email-consent field', () => {
  const formAsset = {
    assetType: 'registration_form',
    content: {
      title: 'Register for Online MBA Webinar',
      submitLabel: 'Submit',
      fields: [
        { id: 'full_name', label: 'Full name', type: 'text', required: true },
        { id: 'email', label: 'Email address', type: 'email', required: true },
      ],
    },
  };
  assert.equal(hasEmailConsentField(formAsset.content.fields), false);
  const check = runAssetChecks(formAsset);
  assert.equal(check.ok, false);
  assert.ok(check.issues.some((i) => i.code === 'missing_email_consent'));
});

test('allows registration form that includes an email-consent field', () => {
  const formAsset = {
    assetType: 'registration_form',
    content: {
      title: 'Register for Online MBA Webinar',
      submitLabel: 'Complete Registration',
      fields: [
        { id: 'full_name', label: 'Full name', type: 'text', required: true },
        { id: 'email', label: 'Email address', type: 'email', required: true },
        {
          id: CONSENT_FIELD_ID,
          label: 'Email consent: I agree to receive event updates from Connected University.',
          type: 'consent',
          required: true,
          enabled: true,
        },
      ],
    },
  };
  assert.equal(hasEmailConsentField(formAsset.content.fields), true);
  assert.equal(runAssetChecks(formAsset).ok, true);
});

test('template generator creates 4 to 6 options with valid budget / CPR math', async () => {
  const generator = createTemplateGenerator();
  const options = await generator.generateRecommendations(sampleBrief);
  assert.ok(options.length >= 4 && options.length <= 6);

  for (const option of options) {
    assert.equal(
      option.estimatedRegistrations,
      Math.round(option.budget / option.costPerReg),
      `CPR math mismatch for ${option.channelId}`
    );
  }

  const summary = summarizePlan(options, sampleBrief);
  assert.equal(summary.paidSpend, sampleBrief.paidBudget);
  assert.ok(summary.totalEstimatedRegistrations > 0);
});

test('template generator produces compliant Google copy and changes on regenerate', async () => {
  const generator = createTemplateGenerator();
  const options = await generator.generateRecommendations(sampleBrief);
  const google = options.find((opt) => opt.channelId === 'google_search');

  const draftA = await generator.generateAdDraft(sampleBrief, google, 0);
  const draftB = await generator.generateAdDraft(sampleBrief, google, 1);

  assert.notEqual(draftA.headline, draftB.headline);
  assert.equal(
    runAssetChecks({ assetType: 'ad', channelId: 'google_search', content: draftA }).ok,
    true
  );
  assert.equal(
    runAssetChecks({ assetType: 'ad', channelId: 'google_search', content: draftB }).ok,
    true
  );
});

test('editing an approved asset resets its status back to draft', () => {
  const initial = {
    id: 'asset-ad-google_search',
    title: 'Google Ad Copy',
    assetType: 'ad',
    channelId: 'google_search',
    status: 'draft',
    content: {
      headline: 'Online MBA Webinar',
      description: 'Join Connected University live on Jan 14 to explore curriculum.',
      cta: 'Register',
    },
  };

  const approved = approveAsset(initial, marketingUser);
  assert.equal(approved.ok, true);
  assert.equal(approved.asset.status, 'approved');

  const edited = applyAssetEdit(approved.asset, {
    ...approved.asset.content,
    headline: 'Updated Online MBA Event',
  });
  assert.equal(edited.status, 'draft');
  assert.equal(edited.approvedBy, null);
  assert.equal(edited.checks.ok, true);
});

test('approval gate blocks approving invalid assets and blocks launch until all pass', () => {
  const invalidGoogleAd = {
    id: 'asset-ad-google_search',
    title: 'Google Ad Copy',
    assetType: 'ad',
    channelId: 'google_search',
    status: 'draft',
    content: {
      headline: 'Guaranteed admission webinar for you now',
      description: 'Join us soon.',
      cta: 'Register',
    },
  };

  const attempt = approveAsset(invalidGoogleAd, marketingUser);
  assert.equal(attempt.ok, false);
  assert.ok(attempt.issues.length >= 2); // Both char limit and prohibited promise

  const campaign = {
    brief: sampleBrief,
    planApprovedAt: new Date().toISOString(),
    recommendations: [{ channelId: 'google_search', channelName: 'Google Search', budget: 1000, estimatedRegistrations: 25, selected: true }],
    assets: [invalidGoogleAd],
  };

  const readiness = evaluateLaunchReadiness(campaign);
  assert.equal(readiness.ready, false);
  assert.ok(readiness.blockers.length > 0);
});

test('launch succeeds only when all assets including page and form are approved', async () => {
  const generator = createTemplateGenerator();
  const options = await generator.generateRecommendations(sampleBrief);
  const selected = options.slice(0, 2);

  const googleAd = approveAsset(
    {
      id: 'asset-ad-google_search',
      title: 'Google Ad Copy',
      assetType: 'ad',
      channelId: 'google_search',
      content: await generator.generateAdDraft(sampleBrief, selected[0], 0),
    },
    marketingUser
  ).asset;

  const landingPage = approveAsset(
    {
      id: 'asset-landing-page',
      title: 'Event Landing Page',
      assetType: 'landing_page',
      content: await generator.generateLandingPage(sampleBrief, 0),
    },
    marketingUser
  ).asset;

  const form = approveAsset(
    {
      id: 'asset-registration-form',
      title: 'Registration Form',
      assetType: 'registration_form',
      content: await generator.generateRegistrationForm(sampleBrief, 0),
    },
    marketingUser
  ).asset;

  const campaign = {
    brief: sampleBrief,
    planApprovedAt: new Date().toISOString(),
    recommendations: selected,
    assets: [googleAd, landingPage, form],
  };

  const readiness = evaluateLaunchReadiness(campaign);
  assert.equal(readiness.ready, true);

  const launch = buildSimulatedLaunch(campaign, marketingUser);
  assert.equal(launch.channelsLive.length, 2);
  assert.equal(launch.launchedBy.email, marketingUser.email);
  assert.ok(launch.landingPageUrl.includes('example.edu'));
});

test('role access allows Marketing, blocks Admissions Advisor (403) and anonymous (401)', () => {
  const anon = checkMarketingAccess(null);
  assert.equal(anon.allowed, false);
  assert.equal(anon.status, 401);

  const advisor = checkMarketingAccess(admissionsUser);
  assert.equal(advisor.allowed, false);
  assert.equal(advisor.status, 403);

  const marketer = checkMarketingAccess(marketingUser);
  assert.equal(marketer.allowed, true);
  assert.equal(marketer.status, 200);
});

test('brief validation catches missing fields and file store persists campaigns and audit logs', () => {
  const invalid = validateBrief({ program: '', registrationGoal: -5, paidBudget: 1000 });
  assert.equal(invalid.ok, false);
  assert.ok(invalid.errors.length >= 2);

  const tempStore = path.join(os.tmpdir(), `edmo-test-store-${Date.now()}.json`);
  const previousStore = process.env.STORE_PATH;
  process.env.STORE_PATH = tempStore;

  try {
    saveCampaign({
      id: 'cmp-test-1',
      status: 'plan_review',
      brief: sampleBrief,
      recommendations: [],
      assets: [],
    });
    appendAuditLog({
      campaignId: 'cmp-test-1',
      userName: marketingUser.name,
      userEmail: marketingUser.email,
      userRole: marketingUser.role,
      action: 'brief_created',
      summary: 'Created test brief.',
    });

    const loaded = getCampaignById('cmp-test-1');
    const logs = listAuditLogs('cmp-test-1');
    assert.equal(loaded.brief.program, 'Online MBA');
    assert.equal(logs.length, 1);
    assert.equal(logs[0].action, 'brief_created');
  } finally {
    if (previousStore === undefined) delete process.env.STORE_PATH;
    else process.env.STORE_PATH = previousStore;
    if (fs.existsSync(tempStore)) fs.unlinkSync(tempStore);
  }
});
