'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, AlertTriangle, ArrowRight, Save, Sparkles } from 'lucide-react';

export default function RecommendationsStep({
  campaign,
  onSavePlan,
  onApprovePlan,
  saving,
  approving,
}) {
  const [options, setOptions] = useState(campaign.recommendations || []);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setOptions(campaign.recommendations || []);
    setDirty(false);
  }, [campaign.id, campaign.updatedAt]);

  const isLaunched = campaign.status === 'launched';

  function updateOption(id, patch) {
    setOptions((prev) =>
      prev.map((opt) => {
        if (opt.id !== id) return opt;
        const nextBudget = patch.budget !== undefined ? Math.max(0, Number(patch.budget) || 0) : opt.budget;
        const nextSelected = patch.selected !== undefined ? patch.selected : opt.selected;
        return {
          ...opt,
          budget: nextBudget,
          selected: nextSelected,
          estimatedRegistrations: Math.round(nextBudget / Math.max(1, opt.costPerReg)),
        };
      })
    );
    setDirty(true);
    setMessage('');
    setError('');
  }

  const selected = options.filter((o) => o.selected);
  const paidSpend = selected
    .filter((o) => o.kind === 'paid')
    .reduce((sum, o) => sum + (Number(o.budget) || 0), 0);
  const ownedSpend = selected
    .filter((o) => o.kind !== 'paid')
    .reduce((sum, o) => sum + (Number(o.budget) || 0), 0);
  const totalEstRegs = selected.reduce(
    (sum, o) => sum + (Number(o.estimatedRegistrations) || 0),
    0
  );

  const goal = Number(campaign.brief.registrationGoal) || 1;
  const paidBudget = Number(campaign.brief.paidBudget) || 0;
  const goalPct = Math.min(100, Math.round((totalEstRegs / goal) * 100));
  const overBudget = paidSpend > paidBudget;
  const meetsGoal = totalEstRegs >= goal;

  async function handleSave() {
    setError('');
    setMessage('');
    try {
      await onSavePlan(options);
      setDirty(false);
      setMessage('Plan changes saved.');
    } catch (err) {
      setError(err.message || 'Could not save plan edits.');
    }
  }

  async function handleApprove() {
    setError('');
    setMessage('');
    try {
      await onApprovePlan(options);
    } catch (err) {
      setError(err.message || 'Could not approve plan.');
    }
  }

  return (
    <div className="space-y-5">
      {/* Summary Strip */}
      <div className="rounded-2xl border border-[#E6E2DA] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-[#646C7A]">
              {campaign.brief.eventType} · {campaign.brief.program}
            </p>
            <h2 className="mt-1 text-lg font-semibold text-[#1B2A4A]">{campaign.brief.title}</h2>
            <p className="mt-1 text-xs text-[#646C7A]">
              Pick the channels you want and adjust budgets. Each estimate uses{' '}
              <code className="rounded bg-[#F6F4EF] px-1 py-0.5 text-[#1B2A4A]">
                budget ÷ channel CPR
              </code>
              .
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="rounded-xl bg-[#FAF9F6] px-4 py-2.5 text-right tabular-nums">
              <p className="text-[11px] text-[#646C7A]">Paid spend / Brief budget</p>
              <p
                className={[
                  'text-base font-bold',
                  overBudget ? 'text-[#B95732]' : 'text-[#1B2A4A]',
                ].join(' ')}
              >
                ${paidSpend.toLocaleString()} / ${paidBudget.toLocaleString()}
              </p>
              {ownedSpend > 0 && (
                <p className="text-[10px] text-[#646C7A]">+ ${ownedSpend.toLocaleString()} owned ops</p>
              )}
            </div>

            <div className="rounded-xl bg-[#FAF9F6] px-4 py-2.5 text-right tabular-nums">
              <p className="text-[11px] text-[#646C7A]">Estimated reg. / Goal</p>
              <p
                className={[
                  'text-base font-bold',
                  meetsGoal ? 'text-[#1F6E4A]' : 'text-[#1B2A4A]',
                ].join(' ')}
              >
                {totalEstRegs.toLocaleString()} / {goal.toLocaleString()}
              </p>
              <p className="text-[10px] text-[#646C7A]">
                {meetsGoal
                  ? `${totalEstRegs - goal} above goal`
                  : `${goal - totalEstRegs} short of goal`}
              </p>
            </div>
          </div>
        </div>

        {/* Goal Progress Bar */}
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-[#1C2434]">
              Progress toward registration goal ({selected.length} of {options.length} channels selected)
            </span>
            <span className="font-semibold text-[#1B2A4A] tabular-nums">{goalPct}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#ECE8E0]">
            <div
              className={[
                'h-full rounded-full transition-all duration-300',
                meetsGoal ? 'bg-[#1F6E4A]' : 'bg-[#1B2A4A]',
              ].join(' ')}
              style={{ width: `${goalPct}%` }}
            />
          </div>
          {overBudget && (
            <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#B95732]">
              <AlertTriangle className="h-3.5 w-3.5" />
              Selected paid channels exceed your brief’s paid budget by $
              {(paidSpend - paidBudget).toLocaleString()}.
            </p>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[#F3C8C2] bg-[#FEF3F2] px-4 py-3 text-sm text-[#B42318]">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-xl border border-[#BFE3D0] bg-[#EDF8F2] px-4 py-3 text-sm text-[#1F6E4A]">
          {message}
        </div>
      )}

      {/* Channel Option Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {options.map((opt) => (
          <div
            key={opt.id}
            className={[
              'rounded-2xl border p-5 transition',
              opt.selected
                ? 'border-[#1B2A4A] bg-white shadow-sm'
                : 'border-[#E6E2DA] bg-[#FAF9F6] opacity-80',
            ].join(' ')}
          >
            <div className="flex items-start justify-between gap-3">
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  disabled={isLaunched}
                  checked={opt.selected}
                  onChange={(e) => updateOption(opt.id, { selected: e.target.checked })}
                  className="mt-1 h-4 w-4 rounded border-[#B8B2A6] accent-[#1B2A4A]"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-[#1B2A4A]">{opt.channelName}</h3>
                    <span
                      className={[
                        'rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
                        opt.kind === 'paid'
                          ? 'bg-[#F3EBE5] text-[#9A4728]'
                          : 'bg-[#E9F3EE] text-[#1F6E4A]',
                      ].join(' ')}
                    >
                      {opt.kind}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#646C7A]">
                    <span className="font-medium text-[#1C2434]">Audience:</span> {opt.audience}
                  </p>
                </div>
              </label>
            </div>

            <p className="mt-3 rounded-xl bg-[#FAF9F6] px-3 py-2 text-xs leading-relaxed text-[#4C5564]">
              {opt.reason}
            </p>

            <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-[#F0EDE6] pt-3.5">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#646C7A]">
                  Editable budget (USD)
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[#646C7A]">
                    $
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={25}
                    disabled={isLaunched || !opt.selected}
                    value={opt.budget}
                    onChange={(e) => updateOption(opt.id, { budget: e.target.value })}
                    className="w-32 rounded-lg border border-[#D8D3C9] bg-white py-1.5 pl-6 pr-2.5 text-sm font-semibold text-[#1C2434] tabular-nums disabled:bg-[#F3F1EC]"
                  />
                </div>
              </div>

              <div className="text-right tabular-nums">
                <p className="text-[11px] text-[#646C7A]">
                  ${opt.budget.toLocaleString()} ÷ ${opt.costPerReg} CPR
                </p>
                <p className="text-base font-bold text-[#1B2A4A]">
                  ~{opt.estimatedRegistrations.toLocaleString()}{' '}
                  <span className="text-xs font-normal text-[#646C7A]">est. regs</span>
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Action Footer */}
      {!isLaunched && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6E2DA] bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs text-[#646C7A]">
            {campaign.planApprovedAt ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-[#1F6E4A]" />
                <span>
                  Plan approved earlier by <strong className="text-[#1C2434]">{campaign.planApprovedBy?.name}</strong>. Re-approving regenerates drafts for the selected channels.
                </span>
              </>
            ) : (
              <span>
                Select at least one channel, then approve to generate ad copy, a landing page, and a registration form.
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {dirty && (
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8D3C9] bg-white px-4 py-2 text-sm font-medium text-[#1C2434] transition hover:bg-[#FAF9F6] disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            )}

            <button
              type="button"
              disabled={approving || selected.length === 0}
              onClick={handleApprove}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1B2A4A] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-[#142038] disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              {approving
                ? 'Generating drafts...'
                : campaign.planApprovedAt
                  ? 'Re-approve Plan & Regenerate Drafts'
                  : 'Approve Plan & Generate Drafts'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
