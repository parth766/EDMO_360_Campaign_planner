import { runAssetChecks } from './checks.js';

/**
 * Validates the Step 1 event brief on the server.
 */
export function validateBrief(input) {
  const errors = [];
  const brief = {
    eventType: String(input?.eventType || '').trim(),
    program: String(input?.program || '').trim(),
    title: String(input?.title || '').trim(),
    dateTime: String(input?.dateTime || '').trim(),
    audience: String(input?.audience || '').trim(),
    registrationGoal: Number(input?.registrationGoal),
    paidBudget: Number(input?.paidBudget),
  };

  if (!brief.eventType) errors.push('Event type is required.');
  if (!brief.program) errors.push('Program name is required.');
  if (!brief.title) errors.push('Event title is required.');
  if (!brief.dateTime) errors.push('Date and time are required.');
  if (!brief.audience) errors.push('Target audience is required.');
  if (!Number.isFinite(brief.registrationGoal) || brief.registrationGoal <= 0) {
    errors.push('Registration goal must be a positive number.');
  }
  if (!Number.isFinite(brief.paidBudget) || brief.paidBudget < 0) {
    errors.push('Paid budget must be 0 or greater.');
  }

  return { ok: errors.length === 0, errors, brief };
}

/**
 * Calculates estimated registrations for one channel option: budget / costPerReg.
 */
export function calculateOptionEstimates(option) {
  const budget = Math.max(0, Number(option.budget) || 0);
  const costPerReg = Math.max(1, Number(option.costPerReg) || 1);
  return {
    ...option,
    budget,
    costPerReg,
    estimatedRegistrations: Math.round(budget / costPerReg),
  };
}

/**
 * Summarizes the selected options against the brief's goal and paid budget.
 */
export function summarizePlan(options = [], brief = {}) {
  const selected = options.filter((option) => option.selected);
  const paidSpend = selected
    .filter((opt) => opt.kind === 'paid')
    .reduce((sum, opt) => sum + (Number(opt.budget) || 0), 0);
  const ownedSpend = selected
    .filter((opt) => opt.kind !== 'paid')
    .reduce((sum, opt) => sum + (Number(opt.budget) || 0), 0);
  const totalSpend = paidSpend + ownedSpend;
  const totalEstimatedRegistrations = selected.reduce(
    (sum, opt) => sum + (Number(opt.estimatedRegistrations) || 0),
    0
  );

  const goal = Number(brief.registrationGoal) || 0;
  const paidBudget = Number(brief.paidBudget) || 0;

  return {
    selectedCount: selected.length,
    paidSpend,
    ownedSpend,
    totalSpend,
    paidBudgetRemaining: paidBudget - paidSpend,
    overPaidBudget: paidSpend > paidBudget,
    totalEstimatedRegistrations,
    registrationGoal: goal,
    goalDelta: totalEstimatedRegistrations - goal,
    meetsGoal: totalEstimatedRegistrations >= goal,
  };
}

/**
 * Applies a user edit to an asset.
 * Importantly, editing an already-approved asset resets its status back to "draft"
 * so any changed copy must pass checks and be re-approved before launch.
 */
export function applyAssetEdit(asset, newContent) {
  const updated = {
    ...asset,
    content: newContent,
    status: 'draft',
    approvedBy: null,
    approvedAt: null,
    updatedAt: new Date().toISOString(),
  };
  updated.checks = runAssetChecks(updated);
  return updated;
}

/**
 * Attempts to approve one asset. Enforces Step 4 checks before allowing approval.
 */
export function approveAsset(asset, user) {
  const checks = runAssetChecks(asset);
  if (!checks.ok) {
    return {
      ok: false,
      asset: { ...asset, checks },
      issues: checks.issues,
    };
  }
  return {
    ok: true,
    asset: {
      ...asset,
      checks,
      status: 'approved',
      approvedBy: { name: user.name, email: user.email },
      approvedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    issues: [],
  };
}

/**
 * Server-side gate before launching a campaign.
 * Every asset must be approved AND still pass Step 4 checks.
 */
export function evaluateLaunchReadiness(campaign) {
  const blockers = [];

  if (!campaign.planApprovedAt) {
    blockers.push('Approve the recommended channel plan before launching.');
  }

  const assets = Array.isArray(campaign.assets) ? campaign.assets : [];
  if (assets.length === 0) {
    blockers.push('No campaign drafts have been generated yet.');
  }

  const hasLandingPage = assets.some((a) => a.assetType === 'landing_page');
  const hasForm = assets.some((a) => a.assetType === 'registration_form');
  if (!hasLandingPage) blockers.push('A landing page draft is required before launch.');
  if (!hasForm) blockers.push('A registration form draft is required before launch.');

  for (const asset of assets) {
    const checks = runAssetChecks(asset);
    if (asset.status !== 'approved') {
      blockers.push(`"${asset.title}" is not approved yet.`);
    } else if (!checks.ok) {
      blockers.push(`"${asset.title}" has check issues: ${checks.issues[0].message}`);
    }
  }

  return {
    ready: blockers.length === 0,
    blockers,
  };
}

/**
 * Builds the simulated launch summary once launch gates pass.
 */
export function buildSimulatedLaunch(campaign, user) {
  const now = new Date().toISOString();
  const slug = campaign.brief.program
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 30);

  const selectedOptions = (campaign.recommendations || []).filter((opt) => opt.selected);
  const channelsLive = selectedOptions.map((opt) => ({
    channelId: opt.channelId,
    channelName: opt.channelName,
    budget: opt.budget,
    estimatedRegistrations: opt.estimatedRegistrations,
    simulatedCampaignId: `sim-${opt.channelId}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    status: 'Live (simulated)',
  }));

  return {
    launchedAt: now,
    launchedBy: { name: user.name, email: user.email },
    landingPageUrl: `https://connected-university.example.edu/events/${slug}`,
    registrationFormUrl: `https://connected-university.example.edu/events/${slug}/register`,
    channelsLive,
    totalBudget: selectedOptions.reduce((sum, opt) => sum + opt.budget, 0),
    totalEstimatedRegistrations: selectedOptions.reduce((sum, opt) => sum + opt.estimatedRegistrations, 0),
    assetsLaunched: (campaign.assets || []).map((a) => ({
      id: a.id,
      title: a.title,
      assetType: a.assetType,
      status: 'Live (simulated)',
    })),
  };
}
