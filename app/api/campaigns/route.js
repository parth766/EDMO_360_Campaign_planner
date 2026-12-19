import { NextResponse } from 'next/server';
import { requireMarketing } from '@/lib/auth';
import { getGenerator } from '@/lib/generator';
import { appendAuditLog, listCampaigns, saveCampaign } from '@/lib/store';
import { summarizePlan, validateBrief } from '@/lib/workflow';

export async function GET(request) {
  const access = requireMarketing(request);
  if (!access.allowed) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }

  const campaigns = listCampaigns().map((campaign) => ({
    ...campaign,
    planSummary: summarizePlan(campaign.recommendations, campaign.brief),
  }));

  return NextResponse.json({ campaigns });
}

export async function POST(request) {
  const access = requireMarketing(request);
  if (!access.allowed) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const validation = validateBrief(body);
  if (!validation.ok) {
    return NextResponse.json(
      { error: validation.errors[0], errors: validation.errors },
      { status: 400 }
    );
  }

  const generator = getGenerator();
  const recommendations = await generator.generateRecommendations(validation.brief);
  const now = new Date().toISOString();

  const campaign = {
    id: `cmp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    status: 'plan_review',
    generatorProvider: generator.providerName,
    createdBy: { name: access.user.name, email: access.user.email },
    createdAt: now,
    updatedAt: now,
    brief: validation.brief,
    recommendations,
    planApprovedAt: null,
    planApprovedBy: null,
    assets: [],
    launch: null,
  };

  const saved = saveCampaign(campaign);

  appendAuditLog({
    campaignId: saved.id,
    campaignTitle: saved.brief.title,
    userName: access.user.name,
    userEmail: access.user.email,
    userRole: access.user.role,
    action: 'brief_created',
    summary: `Created event brief for ${saved.brief.program} (${saved.brief.eventType}) and generated ${recommendations.length} channel options.`,
  });

  return NextResponse.json(
    {
      campaign: {
        ...saved,
        planSummary: summarizePlan(saved.recommendations, saved.brief),
      },
    },
    { status: 201 }
  );
}
