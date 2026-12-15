import { useQuery } from '@tanstack/react-query';
import { fetchModels } from '../services/catalog';

/** Le catalogue est identique pour tous : une minute de cache suffit (le serveur met aussi en cache). */
export function useModels() {
  return useQuery({ queryKey: ['ai-models'], queryFn: fetchModels, staleTime: 60_000 });
}
