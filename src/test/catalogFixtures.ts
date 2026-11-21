import type { AiModel } from '../types/catalog';

export function aiModel(overrides: Partial<AiModel> = {}): AiModel {
  return {
    id: 'anthropic/claude-sonnet-5-5',
    provider: { slug: 'anthropic', name: 'Anthropic' },
    display_name: 'Claude Sonnet 5.5',
    description: 'Équilibre entre qualité, vitesse et coût.',
    category: 'chat',
    context_window: 1_000_000,
    max_output_tokens: 8192,
    supports_streaming: true,
    pricing: { unit: 'credit', per_tokens: 1_000_000, input: 1593, output: 7962, minimum_per_request: 1 },
    ...overrides,
  };
}
