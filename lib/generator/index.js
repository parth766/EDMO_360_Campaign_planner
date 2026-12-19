import { createLlmGenerator } from './llm.js';
import { createTemplateGenerator } from './template.js';

/**
 * Single generator factory used by the rest of the app.
 * - Default: offline template generator (works without any API key).
 * - Optional: LLM generator when GENERATOR_PROVIDER=llm and OPENAI_API_KEY is set.
 */
export function getGenerator() {
  const requested = String(process.env.GENERATOR_PROVIDER || 'template').toLowerCase();
  if (requested === 'llm' && process.env.OPENAI_API_KEY) {
    return createLlmGenerator();
  }
  return createTemplateGenerator();
}

export function getActiveProviderName() {
  const requested = String(process.env.GENERATOR_PROVIDER || 'template').toLowerCase();
  if (requested === 'llm' && process.env.OPENAI_API_KEY) {
    return 'llm';
  }
  return 'template';
}
