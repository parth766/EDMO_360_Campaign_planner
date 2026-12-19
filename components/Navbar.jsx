'use client';

import { History, GraduationCap, Plus, FolderOpen, Sparkles } from 'lucide-react';

export default function Navbar({
  user,
  users,
  onSwitchUser,
  onOpenAudit,
  auditCount,
  campaigns,
  activeCampaignId,
  onSelectCampaign,
  onNewCampaign,
  generatorProvider,
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E6E2DA] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1B2A4A] text-white shadow-sm">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold tracking-tight text-[#1B2A4A]">
                EDMO 360
              </span>
              <span className="rounded-full bg-[#F1EEE7] px-2 py-0.5 text-[11px] font-medium text-[#5A5346]">
                Campaign Planner
              </span>
            </div>
            <p className="text-xs text-[#646C7A]">Connected University · Enrollment Marketing</p>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          {user?.role === 'marketing' && campaigns.length > 0 && (
            <div className="flex items-center gap-1.5 rounded-lg border border-[#E6E2DA] bg-[#FAF9F6] px-2 py-1">
              <FolderOpen className="h-3.5 w-3.5 text-[#646C7A]" />
              <select
                aria-label="Switch campaign"
                value={activeCampaignId || ''}
                onChange={(e) => {
                  if (e.target.value === '__new__') {
                    onNewCampaign();
                  } else {
                    onSelectCampaign(e.target.value);
                  }
                }}
                className="max-w-[180px] bg-transparent text-xs font-medium text-[#1C2434] focus:outline-none"
              >
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.brief.program} ({c.status === 'launched' ? 'Live' : c.status === 'draft_review' ? 'Drafts' : 'Plan'})
                  </option>
                ))}
                <option value="__new__">+ New Event Brief</option>
              </select>
            </div>
          )}

          {user?.role === 'marketing' && (
            <button
              type="button"
              onClick={onNewCampaign}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E2DA] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1B2A4A] transition hover:bg-[#F6F4EF]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New Brief</span>
            </button>
          )}

          {user?.role === 'marketing' && (
            <button
              type="button"
              onClick={onOpenAudit}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E2DA] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1C2434] transition hover:bg-[#F6F4EF]"
            >
              <History className="h-3.5 w-3.5 text-[#646C7A]" />
              <span>Audit Log</span>
              {auditCount > 0 && (
                <span className="rounded-full bg-[#ECE8E0] px-1.5 py-0.5 text-[10px] font-semibold text-[#1B2A4A] tabular-nums">
                  {auditCount}
                </span>
              )}
            </button>
          )}

          <div
            className="hidden items-center gap-1 rounded-full bg-[#F6F4EF] px-2.5 py-1 text-[11px] font-medium text-[#5A5346] md:inline-flex"
            title="Active text generation provider"
          >
            <Sparkles className="h-3 w-3 text-[#B95732]" />
            <span>{generatorProvider === 'llm' ? 'LLM' : 'Offline templates'}</span>
          </div>

          {/* Demo Role Switcher */}
          <div className="flex items-center gap-1.5 rounded-lg border border-[#E6E2DA] bg-[#FAF9F6] px-2.5 py-1">
            <span className="hidden text-[11px] text-[#646C7A] lg:inline">Demo role:</span>
            <select
              aria-label="Switch demo user role"
              value={user?.id || ''}
              onChange={(e) => onSwitchUser(e.target.value)}
              className="bg-transparent text-xs font-semibold text-[#1B2A4A] focus:outline-none"
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role === 'marketing' ? 'Marketing' : 'Admissions'})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </header>
  );
}
