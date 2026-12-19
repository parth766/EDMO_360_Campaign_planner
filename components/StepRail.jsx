'use client';

import { Check } from 'lucide-react';

const STEPS = [
  { id: 'brief', label: '1. Event Brief', short: 'Brief' },
  { id: 'plan', label: '2. Channel Plan', short: 'Plan' },
  { id: 'drafts', label: '3. Drafts & Checks', short: 'Drafts' },
  { id: 'launch', label: '4. Launch', short: 'Launch' },
];

export default function StepRail({ activeStep, onStepChange, campaign }) {
  const hasCampaign = Boolean(campaign);
  const planApproved = Boolean(campaign?.planApprovedAt);
  const isLaunched = campaign?.status === 'launched';
  const assetsApproved =
    Array.isArray(campaign?.assets) &&
    campaign.assets.length > 0 &&
    campaign.assets.every((a) => a.status === 'approved' && a.checks?.ok !== false);

  function isStepUnlocked(stepId) {
    if (stepId === 'brief') return true;
    if (stepId === 'plan') return hasCampaign;
    if (stepId === 'drafts') return planApproved;
    if (stepId === 'launch') return planApproved;
    return false;
  }

  function isStepDone(stepId) {
    if (stepId === 'brief') return hasCampaign;
    if (stepId === 'plan') return planApproved;
    if (stepId === 'drafts') return assetsApproved || isLaunched;
    if (stepId === 'launch') return isLaunched;
    return false;
  }

  return (
    <nav aria-label="Campaign workflow" className="mb-6">
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {STEPS.map((step) => {
          const unlocked = isStepUnlocked(step.id);
          const done = isStepDone(step.id);
          const active = activeStep === step.id;

          return (
            <li key={step.id}>
              <button
                type="button"
                disabled={!unlocked}
                onClick={() => unlocked && onStepChange(step.id)}
                className={[
                  'flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition sm:text-sm',
                  active
                    ? 'border-[#1B2A4A] bg-[#1B2A4A] text-white shadow-sm'
                    : unlocked
                      ? 'border-[#E6E2DA] bg-white text-[#1C2434] hover:border-[#C8C2B7] hover:bg-[#FAF9F6]'
                      : 'cursor-not-allowed border-[#ECEAE4] bg-[#F4F2ED] text-[#9A9F9E]',
                ].join(' ')}
              >
                <span className="truncate">{step.label}</span>
                {done && (
                  <span
                    className={[
                      'ml-2 flex h-5 w-5 shrink-0 items-center justify-center rounded-full',
                      active ? 'bg-white/20 text-white' : 'bg-[#E6F4EC] text-[#1F6E4A]',
                    ].join(' ')}
                  >
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
