'use client';

import { ShieldAlert, ArrowRightLeft } from 'lucide-react';

export default function AccessDenied({ user, marketingUser, onSwitchToMarketing }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-20">
      <div className="rounded-2xl border border-[#E6E2DA] bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#FEF0ED] text-[#B42318]">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-semibold text-[#1B2A4A]">
          You don’t have access to the Campaign Planner
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[#646C7A]">
          You’re currently signed in as <strong className="text-[#1C2434]">{user?.name}</strong>{' '}
          ({user?.email}), an <strong className="text-[#1C2434]">Admissions Advisor</strong>.
          Campaign planning, budgets, ad approvals, and launches are restricted to the
          Enrollment Marketing team — both here in the UI and across every API route.
        </p>

        <div className="mt-5 rounded-xl bg-[#FAF9F6] p-3.5 text-left text-xs text-[#646C7A]">
          <p className="font-semibold text-[#1C2434]">Server verification:</p>
          <p className="mt-1">
            Requests to <code className="rounded bg-[#ECE8E0] px-1 py-0.5">/api/campaigns</code> and{' '}
            <code className="rounded bg-[#ECE8E0] px-1 py-0.5">/api/audit</code> return{' '}
            <code className="rounded bg-[#FEF0ED] px-1 py-0.5 text-[#B42318]">403 Forbidden</code> for
            Admissions Advisor accounts.
          </p>
        </div>

        {marketingUser && (
          <button
            type="button"
            onClick={() => onSwitchToMarketing(marketingUser.id)}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#1B2A4A] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#142038]"
          >
            <ArrowRightLeft className="h-4 w-4" />
            Switch to {marketingUser.name} (Marketing)
          </button>
        )}
      </div>
    </div>
  );
}
