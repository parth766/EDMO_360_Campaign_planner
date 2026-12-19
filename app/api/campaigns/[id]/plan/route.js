import { NextResponse } from 'next/server';
import { requireMarketing } from '@/lib/auth';
import { runAssetChecks } from '@/lib/checks';
import { getGenerator } from '@/lib/generator';
import { appendAuditLog, getCampaignById, saveCampaign } from '@/lib/store';
import { calculateOptionEstimates, evaluateLaunchReadiness, summarizePlan } from '@/lib/workflow';

export async function PATCH(request, context) {
  const access = requireMarketing(request);
  if (!access.allowed) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }

  const { id } = await context.params;
  const campaign = getCampaignById(id);
  if (!campaign) {
    return NextResponse.json({ error: 'Campaign not found.' }, { status: 404 });
  }

  if (campaign.status === 'launched') {
    return NextResponse.json(
      { error: 'Launched campaigns cannot have their plan modified.' },
      { status: 400 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const updates = Array.isArray(body?.recommendations) ? body.recommendations : [];
  if (updates.length === 0) {
    return NextResponse.json({ error: 'No channel updates provided.' }, { status: 400 });
  }

  const updateMap = new Map(updates.map((item) => [item.id, item]));
  const updatedOptions = campaign.recommendations.map((option) => {
    const incoming = updateMap.get(option.id);
    if (!incoming) return option;
    const nextBudget =
      incoming.budget !== undefined ? Math.max(0, Number(incoming.budget) || 0) : option.budget;
    const nextSelected =
      incoming.selected !== undefined ? Boolean(incoming.selected) : option.selected;
    return calculateOptionEstimates({
      ...option,
      budget: nextBudget,
      selected: nextSelected,
    });
  });

  const saved = saveCampaign({
    ...campaign,
    recommendations: updatedOptions,
  });

  appendAuditLog({
    campaignId: saved.id,
    campaignTitle: saved.brief.title,
    userName: access.user.name,
    userEmail: access.user.email,
    userRole: access.user.role,
    action: 'plan_edited',
    summary: `Updated channel selection or budgets (${updatedOptions.filter((o) => o.selected).length} channels selected).`,
  });

  return NextResponse.json({
    campaign: {
      ...saved,
      planSummary: summarizePlan(saved.recommendations, saved.brief),
      launchReadiness: evaluateLaunchReadiness(saved),
    },
  });
}

export async function POST(request, context) {
  const access = requireMarketing(request);
  if (!access.allowed) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }

  const { id } = await context.params;
  const campaign = getCampaignById(id);
  if (!campaign) {
    return NextResponse.json({ error: 'Campaign not found.' }, { status: 404 });
  }

  if (campaign.status === 'launched') {
    return NextResponse.json(
      { error: 'This campaign has already been launched.' },
      { status: 400 }
    );
  }

  // Optionally apply final selection/budget edits sent along with approval.
  let recommendations = campaign.recommendations;
  try {
    const body = await request.json();
    if (Array.isArray(body?.recommendations)) {
      const updateMap = new Map(body.recommendations.map((item) => [item.id, item]));
      recommendations = recommendations.map((option) => {
        const incoming = updateMap.get(option.id);
        if (!incoming) return option;
        return calculateOptionEstimates({
          ...option,
          budget: incoming.budget !== undefined ? Math.max(0, Number(incoming.budget) || 0) : option.budget,
          selected: incoming.selected !== undefined ? Boolean(incoming.selected) : option.selected,
        });
      });
    }
  } catch {
    // Empty body is fine when approving the saved plan as-is.
  }

  const selected = recommendations.filter((opt) => opt.selected);
  if (selected.length === 0) {
    return NextResponse.json(
      { error: 'Select at least one campaign option before approving the plan.' },
      { status: 400 }
    );
  }

  const generator = getGenerator();
  const now = new Date().toISOString();

  let assets;
  try {
    const adAssets = await Promise.all(
      selected.map(async (option) => {
        const content = await generator.generateAdDraft(campaign.brief, option, 0);
        const draft = {
          id: `asset-ad-${option.channelId}`,
          assetType: 'ad',
          channelId: option.channelId,
          channelName: option.channelName,
          title: `${option.shortName} Ad Copy`,
          status: 'draft',
          seed: 0,
          content,
          approvedBy: null,
          approvedAt: null,
          updatedAt: now,
        };
        draft.checks = runAssetChecks(draft);
        return draft;
      })
    );

    const landingContent = await generator.generateLandingPage(campaign.brief, 0);
    const landingAsset = {
      id: 'asset-landing-page',
      assetType: 'landing_page',
      channelId: null,
      channelName: 'Landing Page',
      title: 'Event Landing Page',
      status: 'draft',
      seed: 0,
      content: landingContent,
      approvedBy: null,
      approvedAt: null,
      updatedAt: now,
    };
    landingAsset.checks = runAssetChecks(landingAsset);

    const formContent = await generator.generateRegistrationForm(campaign.brief, 0);
    const formAsset = {
      id: 'asset-registration-form',
      assetType: 'registration_form',
      channelId: null,
      channelName: 'Registration Form',
      title: 'Registration Form',
      status: 'draft',
      seed: 0,
      content: formContent,
      approvedBy: null,
      approvedAt: null,
      updatedAt: now,
    };
    formAsset.checks = runAssetChecks(formAsset);

    assets = [...adAssets, landingAsset, formAsset];
  } catch (err) {
    return NextResponse.json(
      { error: `Failed to generate drafts: ${err.message}` },
      { status: 500 }
    );
  }

  const saved = saveCampaign({
    ...campaign,
    status: 'draft_review',
    generatorProvider: generator.providerName,
    recommendations,
    planApprovedAt: now,
    planApprovedBy: { name: access.user.name, email: access.user.email },
    assets,
  });

  const summary = summarizePlan(saved.recommendations, saved.brief);
  appendAuditLog({
    campaignId: saved.id,
    campaignTitle: saved.brief.title,
    userName: access.user.name,
    userEmail: access.user.email,
    userRole: access.user.role,
    action: 'plan_approved',
    summary: `Approved plan with ${summary.selectedCount} channels (~${summary.totalEstimatedRegistrations} est. registrations) and generated ${assets.length} drafts using ${generator.providerName} provider.`,
  });

  return NextResponse.json({
    campaign: {
      ...saved,
      planSummary: summary,
      launchReadiness: evaluateLaunchReadiness(saved),
    },
  });
}
