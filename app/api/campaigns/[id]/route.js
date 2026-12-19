import { NextResponse } from 'next/server';
import { requireMarketing } from '@/lib/auth';
import { runAssetChecks } from '@/lib/checks';
import { appendAuditLog, deleteCampaignById, getCampaignById } from '@/lib/store';
import { evaluateLaunchReadiness, summarizePlan } from '@/lib/workflow';

function decorateCampaign(campaign) {
  const assetsWithChecks = (campaign.assets || []).map((asset) => ({
    ...asset,
    checks: runAssetChecks(asset),
  }));
  const hydrated = {
    ...campaign,
    assets: assetsWithChecks,
  };
  return {
    ...hydrated,
    planSummary: summarizePlan(hydrated.recommendations, hydrated.brief),
    launchReadiness: evaluateLaunchReadiness(hydrated),
  };
}

export async function GET(request, context) {
  const access = requireMarketing(request);
  if (!access.allowed) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }

  const { id } = await context.params;
  const campaign = getCampaignById(id);
  if (!campaign) {
    return NextResponse.json({ error: 'Campaign not found.' }, { status: 404 });
  }

  return NextResponse.json({ campaign: decorateCampaign(campaign) });
}

export async function DELETE(request, context) {
  const access = requireMarketing(request);
  if (!access.allowed) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }

  const { id } = await context.params;
  const campaign = getCampaignById(id);
  if (!campaign) {
    return NextResponse.json({ error: 'Campaign not found.' }, { status: 404 });
  }

  deleteCampaignById(id);

  appendAuditLog({
    campaignId: id,
    campaignTitle: campaign.brief.title,
    userName: access.user.name,
    userEmail: access.user.email,
    userRole: access.user.role,
    action: 'campaign_deleted',
    summary: `Removed campaign "${campaign.brief.title}".`,
  });

  return NextResponse.json({ deleted: true });
}
