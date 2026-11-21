export type ModelCategory = 'chat' | 'reasoning' | 'coding' | 'multimodal';

/** Modèle disponible, tel que renvoyé par GET /api/v1/ai/models (prix client uniquement). */
export type AiModel = {
  id: string;
  provider: { slug: string; name: string };
  display_name: string;
  description: string | null;
  category: ModelCategory;
  context_window: number;
  max_output_tokens: number;
  supports_streaming: boolean;
  pricing: {
    unit: 'credit';
    per_tokens: number;
    /** crédits pour `per_tokens` jetons d'entrée */
    input: number;
    /** crédits pour `per_tokens` jetons de sortie */
    output: number;
    minimum_per_request: number;
  };
};

export type ModelCatalog = {
  models: AiModel[];
  /** Date du taux de change appliqué (ISO 8601) ; null si aucun taux frais. */
  pricingUpdatedAt: string | null;
};
