import { NextResponse } from 'next/server';
import { requireMarketing } from '@/lib/auth';
import { runAssetChecks } from '@/lib/checks';
import { getGenerator } from '@/lib/generator';
import { appendAuditLog, getCampaignById, saveCampaign } from '@/lib/store';
import {
  applyAssetEdit,
  approveAsset,
  evaluateLaunchReadiness,
  summarizePlan,
} from '@/lib/workflow';

function respondWithCampaign(campaign, extra = {}, status = 200) {
  const hydratedAssets = (campaign.assets || []).map((a) => ({
    ...a,
    checks: runAssetChecks(a),
  }));
  const hydrated = { ...campaign, assets: hydratedAssets };
  return NextResponse.json(
    {
      ...extra,
      campaign: {
        ...hydrated,
        planSummary: summarizePlan(hydrated.recommendations, hydrated.brief),
        launchReadiness: evaluateLaunchReadiness(hydrated),
      },
    },
    { status }
  );
}

export async function PATCH(request, context) {
  const access = requireMarketing(request);
  if (!access.allowed) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }

  const { id, assetId } = await context.params;
  const campaign = getCampaignById(id);
  if (!campaign) {
    return NextResponse.json({ error: 'Campaign not found.' }, { status: 404 });
  }
  if (campaign.status === 'launched') {
    return NextResponse.json({ error: 'Launched assets cannot be edited.' }, { status: 400 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const index = (campaign.assets || []).findIndex((item) => item.id === assetId);
  if (index === -1) {
    return NextResponse.json({ error: 'Asset not found.' }, { status: 404 });
  }

  if (!body?.content || typeof body.content !== 'object') {
    return NextResponse.json({ error: 'Asset content object is required.' }, { status: 400 });
  }

  const existing = campaign.assets[index];
  const wasApproved = existing.status === 'approved';
  const updatedAsset = applyAssetEdit(existing, body.content);

  const nextAssets = [...campaign.assets];
  nextAssets[index] = updatedAsset;
  const saved = saveCampaign({ ...campaign, assets: nextAssets });

  appendAuditLog({
    campaignId: saved.id,
    campaignTitle: saved.brief.title,
    userName: access.user.name,
    userEmail: access.user.email,
    userRole: access.user.role,
    action: 'asset_edited',
    summary: wasApproved
      ? `Edited "${existing.title}" and reset its status to draft for re-approval.`
      : `Edited "${existing.title}".`,
  });

  return respondWithCampaign(saved, { asset: updatedAsset });
}

export async function POST(request, context) {
  const access = requireMarketing(request);
  if (!access.allowed) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }

  const { id, assetId } = await context.params;
  const campaign = getCampaignById(id);
  if (!campaign) {
    return NextResponse.json({ error: 'Campaign not found.' }, { status: 404 });
  }
  if (campaign.status === 'launched') {
    return NextResponse.json({ error: 'Launched assets cannot be modified.' }, { status: 400 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const action = body?.action;
  const index = (campaign.assets || []).findIndex((item) => item.id === assetId);
  if (index === -1) {
    return NextResponse.json({ error: 'Asset not found.' }, { status: 404 });
  }

  const existing = campaign.assets[index];

  if (action === 'approve') {
    // If the user sent unsaved inline content with the approve click, apply it first.
    const candidate =
      body?.content && typeof body.content === 'object'
        ? { ...existing, content: body.content }
        : existing;

    const result = approveAsset(candidate, access.user);
    const nextAssets = [...campaign.assets];
    nextAssets[index] = result.asset;
    const saved = saveCampaign({ ...campaign, assets: nextAssets });

    if (!result.ok) {
      appendAuditLog({
        campaignId: saved.id,
        campaignTitle: saved.brief.title,
        userName: access.user.name,
        userEmail: access.user.email,
        userRole: access.user.role,
        action: 'asset_approval_blocked',
        summary: `Blocked approval of "${existing.title}" (${result.issues.length} check issue${result.issues.length === 1 ? '' : 's'}): ${result.issues[0].message}`,
      });

      return respondWithCampaign(
        saved,
        {
          error: result.issues[0].message,
          issues: result.issues,
          asset: result.asset,
        },
        400
      );
    }

    appendAuditLog({
      campaignId: saved.id,
      campaignTitle: saved.brief.title,
      userName: access.user.name,
      userEmail: access.user.email,
      userRole: access.user.role,
      action: 'asset_approved',
      summary: `Approved "${existing.title}".`,
    });

    return respondWithCampaign(saved, { asset: result.asset });
  }

  if (action === 'regenerate') {
    const generator = getGenerator();
    const nextSeed = (Number(existing.seed) || 0) + 1;
    let newContent;

    try {
      if (existing.assetType === 'ad') {
        const option = campaign.recommendations.find((opt) => opt.channelId === existing.channelId);
        newContent = await generator.generateAdDraft(campaign.brief, option || { channelId: existing.channelId }, nextSeed);
      } else if (existing.assetType === 'landing_page') {
        newContent = await generator.generateLandingPage(campaign.brief, nextSeed);
      } else {
        newContent = await generator.generateRegistrationForm(campaign.brief, nextSeed);
      }
    } catch (err) {
      return NextResponse.json(
        { error: `Failed to regenerate "${existing.title}": ${err.message}` },
        { status: 500 }
      );
    }

    const updatedAsset = {
      ...existing,
      seed: nextSeed,
      content: newContent,
      status: 'draft',
      approvedBy: null,
      approvedAt: null,
      updatedAt: new Date().toISOString(),
    };
    updatedAsset.checks = runAssetChecks(updatedAsset);

    const nextAssets = [...campaign.assets];
    nextAssets[index] = updatedAsset;
    const saved = saveCampaign({
      ...campaign,
      generatorProvider: generator.providerName,
      assets: nextAssets,
    });

    appendAuditLog({
      campaignId: saved.id,
      campaignTitle: saved.brief.title,
      userName: access.user.name,
      userEmail: access.user.email,
      userRole: access.user.role,
      action: 'asset_regenerated',
      summary: `Regenerated "${existing.title}" using ${generator.providerName} provider (variant #${nextSeed + 1}).`,
    });

    return respondWithCampaign(saved, { asset: updatedAsset });
  }

  return NextResponse.json(
    { error: 'Unknown action. Use "approve" or "regenerate".' },
    { status: 400 }
  );
}
