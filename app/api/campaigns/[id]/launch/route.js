import { NextResponse } from 'next/server';
import { requireMarketing } from '@/lib/auth';
import { runAssetChecks } from '@/lib/checks';
import { appendAuditLog, getCampaignById, saveCampaign } from '@/lib/store';
import { buildSimulatedLaunch, evaluateLaunchReadiness, summarizePlan } from '@/lib/workflow';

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
    return NextResponse.json({ error: 'This campaign is already live.' }, { status: 400 });
  }

  // Re-verify all assets and checks right on the server before launching.
  const readiness = evaluateLaunchReadiness(campaign);
  if (!readiness.ready) {
    return NextResponse.json(
      {
        error: 'Campaign cannot launch yet until every asset passes checks and is approved.',
        blockers: readiness.blockers,
      },
      { status: 400 }
    );
  }

  const launch = buildSimulatedLaunch(campaign, access.user);
  const assetsWithChecks = (campaign.assets || []).map((a) => ({
    ...a,
    checks: runAssetChecks(a),
  }));

  const saved = saveCampaign({
    ...campaign,
    assets: assetsWithChecks,
    status: 'launched',
    launch,
  });

  appendAuditLog({
    campaignId: saved.id,
    campaignTitle: saved.brief.title,
    userName: access.user.name,
    userEmail: access.user.email,
    userRole: access.user.role,
    action: 'campaign_launched',
    summary: `Launched ${launch.channelsLive.length} channels and ${launch.assetsLaunched.length} approved assets (simulated) with $${launch.totalBudget.toLocaleString()} total planned budget.`,
  });

  return NextResponse.json({
    campaign: {
      ...saved,
      planSummary: summarizePlan(saved.recommendations, saved.brief),
      launchReadiness: { ready: true, blockers: [] },
    },
  });
}
