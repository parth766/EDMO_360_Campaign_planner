'use client';

import { X, History } from 'lucide-react';

const ACTION_LABELS = {
  brief_created: 'Brief Created',
  plan_edited: 'Plan Edited',
  plan_approved: 'Plan Approved',
  asset_edited: 'Asset Edited',
  asset_regenerated: 'Regenerated',
  asset_approved: 'Asset Approved',
  asset_approval_blocked: 'Approval Blocked',
  campaign_launched: 'Campaign Launched',
  campaign_deleted: 'Campaign Deleted',
};

const ACTION_STYLES = {
  asset_approval_blocked: 'bg-[#FEF0ED] text-[#B42318]',
  campaign_launched: 'bg-[#E8F5EE] text-[#1F6E4A]',
  asset_approved: 'bg-[#E8F5EE] text-[#1F6E4A]',
  plan_approved: 'bg-[#EBF0F7] text-[#1B2A4A]',
};

export default function AuditDrawer({ open, onClose, logs }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-md flex-col border-l border-[#E6E2DA] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#ECE8E0] px-5 py-4">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[#1B2A4A]" />
            <h2 className="text-base font-semibold text-[#1B2A4A]">Audit Trail</h2>
          </div>
          <button
            type="button"
            aria-label="Close audit log"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#646C7A] hover:bg-[#FAF9F6] hover:text-[#1C2434]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {logs.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#646C7A]">
              No actions logged yet. Create a brief or approve an asset to see entries appear here.
            </p>
          ) : (
            <ol className="space-y-3">
              {logs.map((entry) => (
                <li
                  key={entry.id}
                  className="rounded-xl border border-[#ECE8E0] bg-[#FAF9F6] p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={[
                        'rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
                        ACTION_STYLES[entry.action] || 'bg-[#ECE8E0] text-[#4C5564]',
                      ].join(' ')}
                    >
                      {ACTION_LABELS[entry.action] || entry.action}
                    </span>
                    <time className="text-[11px] text-[#646C7A] tabular-nums">
                      {new Date(entry.timestamp).toLocaleString()}
                    </time>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#1C2434]">{entry.summary}</p>
                  <p className="mt-1.5 text-[11px] text-[#646C7A]">
                    {entry.userName} ({entry.userEmail})
                  </p>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}
