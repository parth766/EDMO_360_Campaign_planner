'use client';

import { useState } from 'react';
import { Calendar, DollarSign, Sparkles, Target, ArrowRight } from 'lucide-react';
import { EVENT_TYPES, SAMPLE_BRIEFS } from '@/lib/constants';

export default function BriefStep({ initialBrief, onCreateCampaign, submitting }) {
  const [form, setForm] = useState(
    initialBrief || {
      eventType: SAMPLE_BRIEFS[0].eventType,
      program: SAMPLE_BRIEFS[0].program,
      title: SAMPLE_BRIEFS[0].title,
      dateTime: SAMPLE_BRIEFS[0].dateTime,
      audience: SAMPLE_BRIEFS[0].audience,
      registrationGoal: SAMPLE_BRIEFS[0].registrationGoal,
      paidBudget: SAMPLE_BRIEFS[0].paidBudget,
    }
  );
  const [error, setError] = useState('');

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (error) setError('');
  }

  function loadSample(sample) {
    setForm({
      eventType: sample.eventType,
      program: sample.program,
      title: sample.title,
      dateTime: sample.dateTime,
      audience: sample.audience,
      registrationGoal: sample.registrationGoal,
      paidBudget: sample.paidBudget,
    });
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      await onCreateCampaign(form);
    } catch (err) {
      setError(err.message || 'Could not create campaign brief.');
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[#E6E2DA] bg-white p-6 shadow-sm"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F0EDE6] pb-4">
            <div>
              <h2 className="text-lg font-semibold text-[#1B2A4A]">Start with the event brief</h2>
              <p className="mt-1 text-sm text-[#646C7A]">
                Share the basics below. We’ll suggest 6 channel options with realistic budgets and registration estimates.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_BRIEFS.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => loadSample(sample)}
                  className="rounded-full border border-[#E6E2DA] bg-[#FAF9F6] px-3 py-1 text-xs font-medium text-[#1B2A4A] transition hover:bg-[#F0ECE4]"
                >
                  Try: {sample.label}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="mt-4 rounded-xl border border-[#F3C8C2] bg-[#FEF3F2] px-4 py-3 text-sm text-[#B42318]">
              {error}
            </div>
          )}

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1C2434]">
                Event type
              </label>
              <select
                required
                value={form.eventType}
                onChange={(e) => handleChange('eventType', e.target.value)}
                className="w-full rounded-xl border border-[#D8D3C9] bg-white px-3.5 py-2.5 text-sm text-[#1C2434]"
              >
                {EVENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1C2434]">
                Program
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Online MBA"
                value={form.program}
                onChange={(e) => handleChange('program', e.target.value)}
                className="w-full rounded-xl border border-[#D8D3C9] bg-white px-3.5 py-2.5 text-sm text-[#1C2434]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-[#1C2434]">
                Event title
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Advance Your Career with Connected University’s Online MBA"
                value={form.title}
                onChange={(e) => handleChange('title', e.target.value)}
                className="w-full rounded-xl border border-[#D8D3C9] bg-white px-3.5 py-2.5 text-sm text-[#1C2434]"
              />
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#1C2434]">
                <Calendar className="h-3.5 w-3.5 text-[#646C7A]" />
                Date and time
              </label>
              <input
                type="datetime-local"
                required
                value={form.dateTime}
                onChange={(e) => handleChange('dateTime', e.target.value)}
                className="w-full rounded-xl border border-[#D8D3C9] bg-white px-3.5 py-2.5 text-sm text-[#1C2434] tabular-nums"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#1C2434]">
                  <Target className="h-3.5 w-3.5 text-[#646C7A]" />
                  Reg. goal
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={form.registrationGoal}
                  onChange={(e) => handleChange('registrationGoal', e.target.value)}
                  className="w-full rounded-xl border border-[#D8D3C9] bg-white px-3 py-2.5 text-sm text-[#1C2434] tabular-nums"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#1C2434]">
                  <DollarSign className="h-3.5 w-3.5 text-[#646C7A]" />
                  Paid budget
                </label>
                <input
                  type="number"
                  min={0}
                  step={50}
                  required
                  value={form.paidBudget}
                  onChange={(e) => handleChange('paidBudget', e.target.value)}
                  className="w-full rounded-xl border border-[#D8D3C9] bg-white px-3 py-2.5 text-sm text-[#1C2434] tabular-nums"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-[#1C2434]">
                Who are we trying to reach?
              </label>
              <textarea
                rows={3}
                required
                placeholder="Describe your target audience, experience level, or motivations..."
                value={form.audience}
                onChange={(e) => handleChange('audience', e.target.value)}
                className="w-full resize-none rounded-xl border border-[#D8D3C9] bg-white px-3.5 py-2.5 text-sm text-[#1C2434]"
              />
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#F0EDE6] pt-4">
            <p className="text-xs text-[#646C7A]">
              All edits and approvals are recorded automatically in the audit trail.
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1B2A4A] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-[#142038] disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {submitting ? 'Building recommendations...' : 'Generate Channel Plan'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>

      {/* Helpful Side Card */}
      <aside className="space-y-4">
        <div className="rounded-2xl border border-[#E6E2DA] bg-white p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-[#1B2A4A]">How this planner works</h3>
          <ol className="mt-3 space-y-3 text-xs leading-relaxed text-[#646C7A]">
            <li>
              <strong className="text-[#1C2434]">1. Brief → Recommendations:</strong> We allocate your paid budget across Google Search, Meta, LinkedIn, and Retargeting, plus owned Email & Organic options.
            </li>
            <li>
              <strong className="text-[#1C2434]">2. Plan approval:</strong> Toggle channels and adjust budgets until estimated registrations match your goal.
            </li>
            <li>
              <strong className="text-[#1C2434]">3. Drafts & safety checks:</strong> Copy is generated per channel along with a landing page and registration form. The server blocks character overages, admission promises, or missing email consent.
            </li>
            <li>
              <strong className="text-[#1C2434]">4. Confirmed launch:</strong> Once every asset is approved, one final confirmation puts the simulated campaign live.
            </li>
          </ol>
        </div>

        <div className="rounded-2xl border border-[#E6E2DA] bg-[#FAF9F6] p-5">
          <p className="text-xs font-semibold text-[#1B2A4A]">Cost-per-registration benchmarks</p>
          <p className="mt-1 text-xs text-[#646C7A]">
            Used to estimate registrations (<code className="rounded bg-white px-1 py-0.5">budget ÷ CPR</code>):
          </p>
          <dl className="mt-3 grid grid-cols-2 gap-2 text-xs tabular-nums">
            <div className="flex justify-between rounded-lg bg-white px-2.5 py-1.5">
              <dt className="text-[#646C7A]">Email</dt>
              <dd className="font-semibold text-[#1C2434]">$5</dd>
            </div>
            <div className="flex justify-between rounded-lg bg-white px-2.5 py-1.5">
              <dt className="text-[#646C7A]">Organic</dt>
              <dd className="font-semibold text-[#1C2434]">$8</dd>
            </div>
            <div className="flex justify-between rounded-lg bg-white px-2.5 py-1.5">
              <dt className="text-[#646C7A]">Retargeting</dt>
              <dd className="font-semibold text-[#1C2434]">$20</dd>
            </div>
            <div className="flex justify-between rounded-lg bg-white px-2.5 py-1.5">
              <dt className="text-[#646C7A]">Meta</dt>
              <dd className="font-semibold text-[#1C2434]">$25</dd>
            </div>
            <div className="flex justify-between rounded-lg bg-white px-2.5 py-1.5">
              <dt className="text-[#646C7A]">Google</dt>
              <dd className="font-semibold text-[#1C2434]">$40</dd>
            </div>
            <div className="flex justify-between rounded-lg bg-white px-2.5 py-1.5">
              <dt className="text-[#646C7A]">LinkedIn</dt>
              <dd className="font-semibold text-[#1C2434]">$50</dd>
            </div>
          </dl>
        </div>
      </aside>
    </div>
  );
}
