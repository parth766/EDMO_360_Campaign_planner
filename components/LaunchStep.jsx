'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  Lock,
  Rocket,
  ExternalLink,
  ArrowLeft,
  AlertCircle,
} from 'lucide-react';

export default function LaunchStep({ campaign, onLaunch, onBackToDrafts, launching }) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState('');
  const [blockers, setBlockers] = useState([]);

  const readiness = campaign.launchReadiness || { ready: false, blockers: [] };
  const isLaunched = campaign.status === 'launched' && campaign.launch;
  const selectedOptions = (campaign.recommendations || []).filter((o) => o.selected);
  const assets = campaign.assets || [];

  async function confirmLaunch() {
    setError('');
    setBlockers([]);
    try {
      await onLaunch();
      setConfirmOpen(false);
    } catch (err) {
      setError(err.message || 'Launch blocked by server.');
      setBlockers(err.blockers || []);
      setConfirmOpen(false);
    }
  }

  if (isLaunched) {
    const launch = campaign.launch;
    return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-[#B8DEC9] bg-[#F2FAF5] p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1F6E4A] text-white">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#1F6E4A]">
                  Live (simulated)
                </p>
                <h2 className="mt-0.5 text-xl font-semibold text-[#1B2A4A]">
                  {campaign.brief.program} campaign is live
                </h2>
                <p className="mt-1 text-sm text-[#4C5564]">
                  Launched by <strong className="text-[#1C2434]">{launch.launchedBy?.name}</strong> on{' '}
                  {new Date(launch.launchedAt).toLocaleString()}. No real ad spend was triggered.
                </p>
              </div>
            </div>

            <div className="flex gap-3 text-right tabular-nums">
              <div className="rounded-xl bg-white px-4 py-2.5 shadow-xs">
                <p className="text-[11px] text-[#646C7A]">Planned budget</p>
                <p className="text-base font-bold text-[#1B2A4A]">
                  ${launch.totalBudget.toLocaleString()}
                </p>
              </div>
              <div className="rounded-xl bg-white px-4 py-2.5 shadow-xs">
                <p className="text-[11px] text-[#646C7A]">Est. registrations</p>
                <p className="text-base font-bold text-[#1F6E4A]">
                  ~{launch.totalEstimatedRegistrations.toLocaleString()}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-xl border border-[#DCEFE4] bg-white px-4 py-3">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#646C7A]">Landing page (simulated URL)</p>
                <p className="truncate text-xs font-semibold text-[#1B2A4A]">
                  {launch.landingPageUrl}
                </p>
              </div>
              <ExternalLink className="ml-2 h-4 w-4 shrink-0 text-[#646C7A]" />
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[#DCEFE4] bg-white px-4 py-3">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#646C7A]">Registration form (simulated URL)</p>
                <p className="truncate text-xs font-semibold text-[#1B2A4A]">
                  {launch.registrationFormUrl}
                </p>
              </div>
              <ExternalLink className="ml-2 h-4 w-4 shrink-0 text-[#646C7A]" />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E6E2DA] bg-white p-6 shadow-sm">
          <h3 className="text-sm font-semibold text-[#1B2A4A]">What went live</h3>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#ECE8E0] text-xs text-[#646C7A]">
                  <th className="pb-2.5 font-medium">Channel</th>
                  <th className="pb-2.5 font-medium">Simulated ID</th>
                  <th className="pb-2.5 text-right font-medium">Budget</th>
                  <th className="pb-2.5 text-right font-medium">Est. regs</th>
                  <th className="pb-2.5 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EFE9] tabular-nums">
                {launch.channelsLive.map((ch) => (
                  <tr key={ch.channelId}>
                    <td className="py-3 font-medium text-[#1C2434]">{ch.channelName}</td>
                    <td className="py-3 font-mono text-xs text-[#646C7A]">
                      {ch.simulatedCampaignId}
                    </td>
                    <td className="py-3 text-right font-medium text-[#1C2434]">
                      ${ch.budget.toLocaleString()}
                    </td>
                    <td className="py-3 text-right text-[#646C7A]">
                      ~{ch.estimatedRegistrations.toLocaleString()}
                    </td>
                    <td className="py-3 text-right">
                      <span className="rounded-full bg-[#E8F5EE] px-2.5 py-0.5 text-xs font-semibold text-[#1F6E4A]">
                        {ch.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[#E6E2DA] bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F0EDE6] pb-4">
          <div>
            <h2 className="text-lg font-semibold text-[#1B2A4A]">Final launch checklist</h2>
            <p className="mt-1 text-sm text-[#646C7A]">
              Launch stays locked until every ad, the landing page, and the registration form are approved and pass server checks.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToDrafts}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E2DA] bg-white px-3.5 py-2 text-xs font-medium text-[#1C2434] hover:bg-[#FAF9F6]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Drafts
          </button>
        </div>

        {(error || !readiness.ready) && (
          <div className="mt-4 rounded-xl border border-[#F3C8C2] bg-[#FEF3F2] px-4 py-3.5 text-sm text-[#B42318]">
            <p className="flex items-center gap-2 font-semibold">
              <AlertCircle className="h-4 w-4" />
              {error || 'Not quite ready to launch yet:'}
            </p>
            <ul className="mt-1.5 list-disc space-y-1 pl-6 text-xs">
              {(blockers.length > 0 ? blockers : readiness.blockers).map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Asset Status List */}
        <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
          {assets.map((asset) => {
            const approved = asset.status === 'approved' && (asset.checks?.ok ?? true);
            return (
              <div
                key={asset.id}
                className="flex items-center justify-between rounded-xl border border-[#ECE8E0] bg-[#FAF9F6] px-4 py-3"
              >
                <span className="text-sm font-medium text-[#1C2434]">{asset.title}</span>
                {approved ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F5EE] px-2.5 py-0.5 text-xs font-semibold text-[#1F6E4A]">
                    <CheckCircle2 className="h-3 w-3" />
                    Approved
                  </span>
                ) : (
                  <span className="rounded-full bg-[#F3EFE6] px-2.5 py-0.5 text-xs font-semibold text-[#5A5346]">
                    Pending
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Summary & Launch Button */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#F0EDE6] pt-5">
          <div className="text-xs text-[#646C7A] tabular-nums">
            <strong className="text-[#1C2434]">{selectedOptions.length} channels</strong> ·{' '}
            <strong className="text-[#1C2434]">
              ${selectedOptions.reduce((sum, o) => sum + o.budget, 0).toLocaleString()}
            </strong>{' '}
            planned budget ·{' '}
            <strong className="text-[#1C2434]">
              ~{selectedOptions.reduce((sum, o) => sum + o.estimatedRegistrations, 0).toLocaleString()}
            </strong>{' '}
            est. registrations
          </div>

          <button
            type="button"
            disabled={!readiness.ready || launching}
            onClick={() => setConfirmOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1F6E4A] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#195A3C] disabled:cursor-not-allowed disabled:bg-[#C9C5BC]"
          >
            {readiness.ready ? <Rocket className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
            {launching ? 'Launching...' : 'Confirm & Launch Campaigns'}
          </button>
        </div>
      </div>

      {/* Confirmation Modal */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E6E2DA] bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-[#1B2A4A]">Ready to launch (simulated)?</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#646C7A]">
              You’re about to mark <strong className="text-[#1C2434]">{assets.length} approved assets</strong> across{' '}
              <strong className="text-[#1C2434]">{selectedOptions.length} channels</strong> as live for{' '}
              <strong className="text-[#1C2434]">{campaign.brief.program}</strong>. This is a safe simulation — no external ads or emails are sent.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="rounded-xl border border-[#E6E2DA] px-4 py-2 text-sm font-medium text-[#1C2434] hover:bg-[#FAF9F6]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={launching}
                onClick={confirmLaunch}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F6E4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#195A3C] disabled:opacity-60"
              >
                <Rocket className="h-4 w-4" />
                {launching ? 'Launching...' : 'Yes, Launch Now'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
