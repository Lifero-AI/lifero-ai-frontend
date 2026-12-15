import type { DataEnvelope } from '../types/auth';
import type { AiModel, ModelCatalog } from '../types/catalog';
import { api } from './api';

type ModelsResponse = DataEnvelope<AiModel[]> & { meta: { pricing_updated_at: string | null } };

export async function fetchModels(): Promise<ModelCatalog> {
  const { data } = await api.get<ModelsResponse>('/ai/models');

  return { models: data.data, pricingUpdatedAt: data.meta.pricing_updated_at };
}
