import { NextResponse } from 'next/server';
import { requireMarketing } from '@/lib/auth';
import { listAuditLogs } from '@/lib/store';

export async function GET(request) {
  const access = requireMarketing(request);
  if (!access.allowed) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }

  const { searchParams } = new URL(request.url);
  const campaignId = searchParams.get('campaignId');
  const logs = listAuditLogs(campaignId || null);

  return NextResponse.json({ logs });
}
