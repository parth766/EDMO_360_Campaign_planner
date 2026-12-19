import {
  BANNED_PROMISE_PATTERNS,
  CHANNELS,
  CONSENT_FIELD_ID,
  LANDING_PAGE_LIMITS,
} from './constants.js';

/**
 * Checks a single text field for promises of admission or guaranteed outcomes.
 */
function findPromiseIssues(fieldLabel, text, fieldKey) {
  if (!text || typeof text !== 'string') return [];

  const issues = [];
  for (const rule of BANNED_PROMISE_PATTERNS) {
    const match = text.match(rule.regex);
    if (match) {
      issues.push({
        code: 'prohibited_promise',
        field: fieldKey,
        message: `${fieldLabel} promises admission or an outcome ("${match[0]}"). Please rephrase to focus on what attendees will learn instead.`,
      });
    }
  }
  return issues;
}

/**
 * Checks a single text field against its maximum character length.
 */
function checkCharLimit(fieldLabel, text, maxLength, fieldKey) {
  const value = typeof text === 'string' ? text : '';
  if (value.length > maxLength) {
    return {
      code: 'char_limit',
      field: fieldKey,
      message: `${fieldLabel} is ${value.length} characters, over the ${maxLength}-character limit.`,
    };
  }
  if (value.trim().length === 0) {
    return {
      code: 'required',
      field: fieldKey,
      message: `${fieldLabel} cannot be empty.`,
    };
  }
  return null;
}

/**
 * Checks whether a registration form has an active email-consent field.
 */
export function hasEmailConsentField(fields = []) {
  return Array.isArray(fields) && fields.some((field) => {
    if (!field || field.enabled === false) return false;
    const id = String(field.id || '').toLowerCase();
    const label = String(field.label || '').toLowerCase();
    const isConsentType = field.type === 'consent' || field.type === 'checkbox';
    const mentionsConsent =
      id === CONSENT_FIELD_ID ||
      (label.includes('email') && (label.includes('consent') || label.includes('agree') || label.includes('permission') || label.includes('updates')));
    return isConsentType && mentionsConsent;
  });
}

/**
 * Runs all Step 4 compliance and formatting checks on a single asset.
 * Returns { ok: boolean, issues: Array<{ code, field, message }> }.
 */
export function runAssetChecks(asset) {
  const issues = [];
  if (!asset || !asset.content) {
    return {
      ok: false,
      issues: [{ code: 'invalid_asset', field: 'content', message: 'Asset content is missing.' }],
    };
  }

  const content = asset.content;

  if (asset.assetType === 'ad') {
    const channel = CHANNELS[asset.channelId];
    const limits = channel?.limits || {};

    for (const [key, maxLen] of Object.entries(limits)) {
      const label = formatFieldLabel(key, channel?.shortName);
      const lengthIssue = checkCharLimit(label, content[key], maxLen, key);
      if (lengthIssue) issues.push(lengthIssue);
      issues.push(...findPromiseIssues(label, content[key], key));
    }

    if (typeof content.cta === 'string') {
      issues.push(...findPromiseIssues('CTA', content.cta, 'cta'));
      if (content.cta.trim().length === 0) {
        issues.push({ code: 'required', field: 'cta', message: 'CTA button text cannot be empty.' });
      }
    }
  } else if (asset.assetType === 'landing_page') {
    for (const [key, maxLen] of Object.entries(LANDING_PAGE_LIMITS)) {
      const label = formatFieldLabel(key);
      const lengthIssue = checkCharLimit(label, content[key], maxLen, key);
      if (lengthIssue) issues.push(lengthIssue);
      issues.push(...findPromiseIssues(label, content[key], key));
    }

    if (Array.isArray(content.highlights)) {
      content.highlights.forEach((item, index) => {
        issues.push(...findPromiseIssues(`Highlight ${index + 1}`, item, `highlights.${index}`));
      });
    }
  } else if (asset.assetType === 'registration_form') {
    const titleIssue = checkCharLimit('Form title', content.title, 80, 'title');
    if (titleIssue) issues.push(titleIssue);
    issues.push(...findPromiseIssues('Form title', content.title, 'title'));

    const submitIssue = checkCharLimit('Submit button label', content.submitLabel, 32, 'submitLabel');
    if (submitIssue) issues.push(submitIssue);
    issues.push(...findPromiseIssues('Submit button label', content.submitLabel, 'submitLabel'));

    if (!Array.isArray(content.fields) || content.fields.length === 0) {
      issues.push({
        code: 'required',
        field: 'fields',
        message: 'Registration form must include at least one field.',
      });
    } else {
      content.fields.forEach((field, index) => {
        issues.push(...findPromiseIssues(`Form field "${field.label || index + 1}"`, field.label, `fields.${index}.label`));
      });
    }

    if (!hasEmailConsentField(content.fields)) {
      issues.push({
        code: 'missing_email_consent',
        field: 'fields',
        message: 'Registration form must include an email-consent field before it can be approved.',
      });
    }
  }

  return {
    ok: issues.length === 0,
    issues,
  };
}

function formatFieldLabel(key, channelShortName) {
  const labels = {
    headline: 'Headline',
    description: 'Description',
    primaryText: 'Primary text',
    subject: 'Subject line',
    body: 'Body copy',
    subheadline: 'Subheadline',
    cta: 'CTA',
  };
  const base = labels[key] || key;
  return channelShortName ? `${channelShortName} ${base.toLowerCase()}` : base;
}
