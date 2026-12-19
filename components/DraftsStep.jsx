'use client';

import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Save,
  Plus,
  Trash2,
  ArrowRight,
  Globe,
  FileCheck2,
  Megaphone,
} from 'lucide-react';
import { CHANNELS, CONSENT_FIELD_ID, LANDING_PAGE_LIMITS } from '@/lib/constants';
import { hasEmailConsentField } from '@/lib/checks';

function CharCounter({ value, limit }) {
  const len = (value || '').length;
  const over = len > limit;
  return (
    <span
      className={[
        'text-[11px] font-medium tabular-nums',
        over ? 'text-[#B42318] font-bold' : 'text-[#646C7A]',
      ].join(' ')}
    >
      {len}/{limit} chars
    </span>
  );
}

function AssetCard({ asset, isLaunched, onSave, onApprove, onRegenerate }) {
  const [draft, setDraft] = useState(asset.content);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState('');
  const [localError, setLocalError] = useState('');
  const [localIssues, setLocalIssues] = useState([]);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setDraft(asset.content);
    setDirty(false);
    setLocalIssues(asset.checks?.issues || []);
    setLocalError('');
  }, [asset.id, asset.updatedAt, asset.status]);

  function updateField(key, value) {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
    setNotice('');
    setLocalError('');
  }

  function updateHighlight(index, value) {
    const next = [...(draft.highlights || [])];
    next[index] = value;
    updateField('highlights', next);
  }

  function toggleConsentField() {
    const fields = Array.isArray(draft.fields) ? [...draft.fields] : [];
    const existingIndex = fields.findIndex(
      (f) => f.id === CONSENT_FIELD_ID || (f.type === 'consent' && String(f.label || '').toLowerCase().includes('email'))
    );
    if (existingIndex !== -1) {
      fields.splice(existingIndex, 1);
    } else {
      fields.push({
        id: CONSENT_FIELD_ID,
        label: 'Email consent: I agree to receive event reminders and admissions updates from Connected University.',
        type: 'consent',
        required: true,
        enabled: true,
      });
    }
    updateField('fields', fields);
  }

  function updateFormField(index, key, value) {
    const next = (draft.fields || []).map((f, i) => (i === index ? { ...f, [key]: value } : f));
    updateField('fields', next);
  }

  function removeFormField(index) {
    const next = (draft.fields || []).filter((_, i) => i !== index);
    updateField('fields', next);
  }

  function addFormField() {
    const next = [
      ...(draft.fields || []),
      {
        id: `custom_${Date.now().toString(36)}`,
        label: 'Current city or country',
        type: 'text',
        required: false,
        enabled: true,
      },
    ];
    updateField('fields', next);
  }

  async function handleSave() {
    setBusy('save');
    setLocalError('');
    setNotice('');
    try {
      const result = await onSave(asset.id, draft);
      setDirty(false);
      setLocalIssues(result?.asset?.checks?.issues || []);
      setNotice(
        asset.status === 'approved'
          ? 'Saved. Because you edited an approved asset, it moved back to draft for re-approval.'
          : 'Draft saved.'
      );
    } catch (err) {
      setLocalError(err.message || 'Could not save draft.');
    } finally {
      setBusy('');
    }
  }

  async function handleApprove() {
    setBusy('approve');
    setLocalError('');
    setNotice('');
    try {
      await onApprove(asset.id, dirty ? draft : undefined);
      setDirty(false);
      setLocalIssues([]);
      setNotice('Approved and logged.');
    } catch (err) {
      setLocalError(err.message || 'Approval blocked by checks.');
      setLocalIssues(err.issues || []);
    } finally {
      setBusy('');
    }
  }

  async function handleRegenerate() {
    setBusy('regen');
    setLocalError('');
    setNotice('');
    try {
      await onRegenerate(asset.id);
      setDirty(false);
      setNotice('Generated a fresh variant.');
    } catch (err) {
      setLocalError(err.message || 'Could not regenerate asset.');
    } finally {
      setBusy('');
    }
  }

  const limits =
    asset.assetType === 'ad'
      ? CHANNELS[asset.channelId]?.limits || {}
      : asset.assetType === 'landing_page'
        ? LANDING_PAGE_LIMITS
        : {};

  const isApproved = asset.status === 'approved' && (asset.checks?.ok ?? true);
  const consentPresent =
    asset.assetType === 'registration_form' ? hasEmailConsentField(draft.fields) : true;

  const Icon =
    asset.assetType === 'landing_page'
      ? Globe
      : asset.assetType === 'registration_form'
        ? FileCheck2
        : Megaphone;

  return (
    <article
      className={[
        'rounded-2xl border bg-white p-5 shadow-sm transition',
        localIssues.length > 0 && !isApproved
          ? 'border-[#E7ABA3]'
          : isApproved
            ? 'border-[#B8DEC9]'
            : 'border-[#E6E2DA]',
      ].join(' ')}
    >
      {/* Card Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F0EDE6] pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F4F1EA] text-[#1B2A4A]">
            <Icon className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#1B2A4A]">{asset.title}</h3>
            <p className="text-xs text-[#646C7A]">
              {asset.assetType === 'ad'
                ? `${asset.channelName} · Variant #${(Number(asset.seed) || 0) + 1}`
                : asset.assetType === 'landing_page'
                  ? `Shared event page · Variant #${(Number(asset.seed) || 0) + 1}`
                  : `Event signup form · Variant #${(Number(asset.seed) || 0) + 1}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isApproved ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F5EE] px-2.5 py-1 text-xs font-semibold text-[#1F6E4A]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Approved
            </span>
          ) : localIssues.length > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF0ED] px-2.5 py-1 text-xs font-semibold text-[#B42318]">
              <AlertCircle className="h-3.5 w-3.5" />
              {localIssues.length} issue{localIssues.length === 1 ? '' : 's'}
            </span>
          ) : (
            <span className="rounded-full bg-[#F3EFE6] px-2.5 py-1 text-xs font-semibold text-[#5A5346]">
              Needs approval
            </span>
          )}
        </div>
      </div>

      {/* Editor Body */}
      <div className="mt-4 space-y-3.5">
        {asset.assetType === 'ad' && (
          <>
            {Object.keys(limits).map((key) => {
              const isMultiline = key === 'primaryText' || key === 'body' || key === 'description';
              const fieldLabel = {
                headline: 'Headline',
                description: 'Description',
                primaryText: 'Primary text',
                subject: 'Subject line',
                body: 'Body copy',
              }[key] || key;

              return (
                <div key={key}>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-semibold text-[#1C2434]">{fieldLabel}</label>
                    <CharCounter value={draft[key]} limit={limits[key]} />
                  </div>
                  {isMultiline ? (
                    <textarea
                      rows={key === 'body' ? 4 : 2}
                      disabled={isLaunched}
                      value={draft[key] || ''}
                      onChange={(e) => updateField(key, e.target.value)}
                      className="w-full rounded-xl border border-[#D8D3C9] bg-white px-3 py-2 text-sm text-[#1C2434] disabled:bg-[#F7F5F1]"
                    />
                  ) : (
                    <input
                      type="text"
                      disabled={isLaunched}
                      value={draft[key] || ''}
                      onChange={(e) => updateField(key, e.target.value)}
                      className="w-full rounded-xl border border-[#D8D3C9] bg-white px-3 py-2 text-sm text-[#1C2434] disabled:bg-[#F7F5F1]"
                    />
                  )}
                </div>
              );
            })}

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1C2434]">CTA button</label>
              <input
                type="text"
                disabled={isLaunched}
                value={draft.cta || ''}
                onChange={(e) => updateField('cta', e.target.value)}
                className="w-full rounded-xl border border-[#D8D3C9] bg-white px-3 py-2 text-sm text-[#1C2434] sm:w-56 disabled:bg-[#F7F5F1]"
              />
            </div>
          </>
        )}

        {asset.assetType === 'landing_page' && (
          <>
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-semibold text-[#1C2434]">Page headline</label>
                <CharCounter value={draft.headline} limit={LANDING_PAGE_LIMITS.headline} />
              </div>
              <input
                type="text"
                disabled={isLaunched}
                value={draft.headline || ''}
                onChange={(e) => updateField('headline', e.target.value)}
                className="w-full rounded-xl border border-[#D8D3C9] bg-white px-3 py-2 text-sm text-[#1C2434]"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-semibold text-[#1C2434]">Subheadline</label>
                <CharCounter value={draft.subheadline} limit={LANDING_PAGE_LIMITS.subheadline} />
              </div>
              <textarea
                rows={2}
                disabled={isLaunched}
                value={draft.subheadline || ''}
                onChange={(e) => updateField('subheadline', e.target.value)}
                className="w-full rounded-xl border border-[#D8D3C9] bg-white px-3 py-2 text-sm text-[#1C2434]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1C2434]">Key highlights</label>
              <div className="space-y-2">
                {(draft.highlights || []).map((item, idx) => (
                  <input
                    key={idx}
                    type="text"
                    disabled={isLaunched}
                    value={item}
                    onChange={(e) => updateHighlight(idx, e.target.value)}
                    className="w-full rounded-xl border border-[#D8D3C9] bg-white px-3 py-2 text-sm text-[#1C2434]"
                  />
                ))}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1C2434]">Schedule note</label>
                <input
                  type="text"
                  disabled={isLaunched}
                  value={draft.scheduleNote || ''}
                  onChange={(e) => updateField('scheduleNote', e.target.value)}
                  className="w-full rounded-xl border border-[#D8D3C9] bg-white px-3 py-2 text-sm text-[#1C2434]"
                />
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#1C2434]">CTA button</label>
                  <CharCounter value={draft.cta} limit={LANDING_PAGE_LIMITS.cta} />
                </div>
                <input
                  type="text"
                  disabled={isLaunched}
                  value={draft.cta || ''}
                  onChange={(e) => updateField('cta', e.target.value)}
                  className="w-full rounded-xl border border-[#D8D3C9] bg-white px-3 py-2 text-sm text-[#1C2434]"
                />
              </div>
            </div>
          </>
        )}

        {asset.assetType === 'registration_form' && (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1C2434]">Form title</label>
                <input
                  type="text"
                  disabled={isLaunched}
                  value={draft.title || ''}
                  onChange={(e) => updateField('title', e.target.value)}
                  className="w-full rounded-xl border border-[#D8D3C9] bg-white px-3 py-2 text-sm text-[#1C2434]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1C2434]">Submit button</label>
                <input
                  type="text"
                  disabled={isLaunched}
                  value={draft.submitLabel || ''}
                  onChange={(e) => updateField('submitLabel', e.target.value)}
                  className="w-full rounded-xl border border-[#D8D3C9] bg-white px-3 py-2 text-sm text-[#1C2434]"
                />
              </div>
            </div>

            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold text-[#1C2434]">Form fields</label>
                {!isLaunched && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={toggleConsentField}
                      className={[
                        'rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition',
                        consentPresent
                          ? 'border-[#E6E2DA] bg-[#FAF9F6] text-[#646C7A] hover:bg-[#FEF0ED] hover:text-[#B42318]'
                          : 'border-[#BFE3D0] bg-[#EDF8F2] text-[#1F6E4A]',
                      ].join(' ')}
                    >
                      {consentPresent ? 'Remove email consent (test check)' : '+ Add email consent field'}
                    </button>
                    <button
                      type="button"
                      onClick={addFormField}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E6E2DA] bg-white px-2.5 py-1 text-[11px] font-medium text-[#1B2A4A] hover:bg-[#FAF9F6]"
                    >
                      <Plus className="h-3 w-3" />
                      Add field
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                {(draft.fields || []).map((field, idx) => (
                  <div
                    key={field.id || idx}
                    className={[
                      'flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2',
                      field.type === 'consent'
                        ? 'border-[#BFE3D0] bg-[#F5FBF7]'
                        : 'border-[#ECE8E0] bg-[#FAF9F6]',
                    ].join(' ')}
                  >
                    <input
                      type="text"
                      disabled={isLaunched}
                      value={field.label}
                      onChange={(e) => updateFormField(idx, 'label', e.target.value)}
                      className="min-w-[200px] flex-1 rounded-lg border border-[#D8D3C9] bg-white px-2.5 py-1 text-xs text-[#1C2434]"
                    />
                    <span className="rounded-md bg-white px-2 py-1 text-[10px] font-semibold uppercase text-[#646C7A]">
                      {field.type}
                    </span>
                    <label className="flex items-center gap-1 text-[11px] text-[#646C7A]">
                      <input
                        type="checkbox"
                        disabled={isLaunched}
                        checked={Boolean(field.required)}
                        onChange={(e) => updateFormField(idx, 'required', e.target.checked)}
                        className="accent-[#1B2A4A]"
                      />
                      Required
                    </label>
                    {!isLaunched && (
                      <button
                        type="button"
                        aria-label={`Remove ${field.label}`}
                        onClick={() => removeFormField(idx)}
                        className="rounded-md p-1 text-[#646C7A] hover:bg-[#FEF0ED] hover:text-[#B42318]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Check Errors / Server Messages */}
      {(localError || localIssues.length > 0) && !isApproved && (
        <div className="mt-4 rounded-xl border border-[#F3C8C2] bg-[#FEF3F2] px-3.5 py-2.5 text-xs text-[#B42318]">
          <p className="font-semibold">Approval blocked by server checks:</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            {(localIssues.length > 0 ? localIssues : [{ message: localError }]).map((issue, i) => (
              <li key={i}>{issue.message}</li>
            ))}
          </ul>
        </div>
      )}

      {notice && (
        <p className="mt-3 text-xs font-medium text-[#1F6E4A]">{notice}</p>
      )}

      {/* Actions */}
      {!isLaunched && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0EDE6] pt-3.5">
          <div className="text-[11px] text-[#646C7A]">
            {asset.approvedBy ? (
              <>
                Approved by <strong className="text-[#1C2434]">{asset.approvedBy.name}</strong>
              </>
            ) : (
              <span>Editing an approved asset resets it to draft.</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={Boolean(busy)}
              onClick={handleRegenerate}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E2DA] bg-white px-3 py-1.5 text-xs font-medium text-[#1C2434] transition hover:bg-[#FAF9F6] disabled:opacity-50"
            >
              <RefreshCw className={['h-3.5 w-3.5', busy === 'regen' ? 'animate-spin' : ''].join(' ')} />
              Regenerate
            </button>

            {dirty && (
              <button
                type="button"
                disabled={Boolean(busy)}
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D3C9] bg-white px-3 py-1.5 text-xs font-medium text-[#1B2A4A] transition hover:bg-[#FAF9F6] disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {busy === 'save' ? 'Saving...' : 'Save Edit'}
              </button>
            )}

            <button
              type="button"
              disabled={Boolean(busy) || (isApproved && !dirty)}
              onClick={handleApprove}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F6E4A] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#195A3C] disabled:opacity-50"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {busy === 'approve'
                ? 'Checking...'
                : isApproved && !dirty
                  ? 'Approved'
                  : 'Approve Asset'}
            </button>
          </div>
        </div>
      )}
    </article>
  );
}

export default function DraftsStep({
  campaign,
  onSaveAsset,
  onApproveAsset,
  onRegenerateAsset,
  onGoToLaunch,
}) {
  const assets = campaign.assets || [];
  const approvedCount = assets.filter(
    (a) => a.status === 'approved' && (a.checks?.ok ?? true)
  ).length;
  const allApproved = assets.length > 0 && approvedCount === assets.length;
  const isLaunched = campaign.status === 'launched';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E6E2DA] bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold text-[#1B2A4A]">Review drafts & safety checks</h2>
          <p className="mt-1 text-sm text-[#646C7A]">
            Every channel ad, landing page, and registration form must pass checks and be approved before launch.
          </p>
          <p className="mt-1.5 text-xs text-[#646C7A]">
            Try exceeding Google’s 30-char headline, writing <code className="rounded bg-[#F6F4EF] px-1 py-0.5">&quot;guaranteed admission&quot;</code>, or removing email consent — the server blocks approval.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[#FAF9F6] px-4 py-2 text-center tabular-nums">
            <p className="text-[11px] text-[#646C7A]">Approved</p>
            <p
              className={[
                'text-lg font-bold',
                allApproved ? 'text-[#1F6E4A]' : 'text-[#1B2A4A]',
              ].join(' ')}
            >
              {approvedCount}/{assets.length}
            </p>
          </div>

          <button
            type="button"
            onClick={onGoToLaunch}
            className={[
              'inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition',
              allApproved || isLaunched
                ? 'bg-[#1B2A4A] text-white hover:bg-[#142038]'
                : 'border border-[#D8D3C9] bg-white text-[#1C2434] hover:bg-[#FAF9F6]',
            ].join(' ')}
          >
            <span>{isLaunched ? 'View Live Campaign' : 'Go to Launch'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {assets.map((asset) => (
          <AssetCard
            key={asset.id}
            asset={asset}
            isLaunched={isLaunched}
            onSave={onSaveAsset}
            onApprove={onApproveAsset}
            onRegenerate={onRegenerateAsset}
          />
        ))}
      </div>
    </div>
  );
}
