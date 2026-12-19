import { CHANNELS, CONSENT_FIELD_ID } from '../constants.js';
import { createTemplateGenerator } from './template.js';

/**
 * Optional LLM provider using an OpenAI-compatible Chat Completions endpoint.
 * Reads OPENAI_API_KEY, OPENAI_MODEL, and OPENAI_BASE_URL from environment variables.
 * Never commits keys. Falls back clearly if the API key is missing.
 */
export function createLlmGenerator() {
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
  const baseUrl = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
  const fallbackTemplate = createTemplateGenerator();

  async function callJsonCompletion(systemPrompt, userPrompt) {
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY is not configured. Set GENERATOR_PROVIDER=template or provide an API key.');
    }

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.7,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`LLM request failed (${response.status}): ${errorText.slice(0, 200)}`);
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('LLM returned an empty response.');
    }
    return JSON.parse(content);
  }

  return {
    providerName: 'llm',

    async generateRecommendations(brief) {
      // Reuse deterministic channel math & CPR so budget estimates stay verifiable.
      return fallbackTemplate.generateRecommendations(brief);
    },

    async generateAdDraft(brief, option, seed = 0) {
      const channel = CHANNELS[option.channelId];
      const limitsText = Object.entries(channel?.limits || {})
        .map(([k, v]) => `${k} <= ${v} characters`)
        .join(', ');

      const requiredKeys =
        option.channelId === 'google_search'
          ? 'headline, description, cta'
          : option.channelId === 'email'
            ? 'subject, body, cta'
            : option.channelId === 'organic'
              ? 'headline, body, cta'
              : 'headline, primaryText, cta';

      const json = await callJsonCompletion(
        'You write grounded, warm higher-education marketing copy for Connected University (fictional). Never promise admission, jobs, placement, or guaranteed outcomes. Return strictly valid JSON.',
        `Write ${channel.name} copy for: ${JSON.stringify(brief)}. Variation #${seed + 1}. Required JSON keys: ${requiredKeys}. Respect these limits strictly: ${limitsText}.`
      );
      return json;
    },

    async generateLandingPage(brief, seed = 0) {
      return callJsonCompletion(
        'You write clear, warm landing page copy for Connected University events. Never promise admission or guaranteed outcomes. Return strictly valid JSON with keys: headline (<=80 chars), subheadline (<=180 chars), highlights (array of 3 concise strings), scheduleNote, cta (<=32 chars).',
        `Event brief: ${JSON.stringify(brief)}. Variation #${seed + 1}.`
      );
    },

    async generateRegistrationForm(brief, seed = 0) {
      const form = await callJsonCompletion(
        `You design clean event registration forms for Connected University. Return JSON with keys: title (<=80 chars), submitLabel (<=32 chars), fields (array of { id, label, type, required, enabled }). Always include a required consent field with id "${CONSENT_FIELD_ID}" and type "consent".`,
        `Event brief: ${JSON.stringify(brief)}. Variation #${seed + 1}.`
      );
      return form;
    },
  };
}
