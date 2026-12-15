import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import { useModels } from '../hooks/useModels';
import { describeError } from '../lib/formErrors';
import { categoryLabels, formatNumber, formatTokens } from '../lib/format';
import { toApiError } from '../services/apiError';

export default function ModelsPage() {
  const { data, isPending, error, refetch } = useModels();

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="text-3xl font-semibold">Modèles</h1>
      <p className="mt-2 max-w-2xl text-slate-400">
        Les prix sont en crédits pour un million de jetons. Chaque requête facturée coûte au minimum 1 crédit.
      </p>

      <div className="mt-8">
        {error ? (
          <div className="space-y-3">
            <Alert>{describeError(toApiError(error))}</Alert>
            <Button variant="ghost" onClick={() => void refetch()}>
              Réessayer
            </Button>
          </div>
        ) : isPending ? (
          <p className="text-slate-400">Chargement des modèles…</p>
        ) : data.models.length === 0 ? (
          <p className="text-slate-400">
            Aucun modèle n'est disponible pour le moment. Réessayez dans quelques instants.
          </p>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {data.models.map((model) => (
              <li key={model.id} className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold">{model.display_name}</h2>
                    <p className="text-sm text-slate-400">{model.provider.name}</p>
                  </div>
                  <span className="shrink-0 rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-300">
                    {categoryLabels[model.category]}
                  </span>
                </div>

                {model.description ? <p className="mt-3 text-sm text-slate-300">{model.description}</p> : null}

                <dl className="mt-5 space-y-2 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-400">Entrée</dt>
                    <dd className="font-medium text-amber-300">{formatNumber(model.pricing.input)} crédits / M</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-400">Sortie</dt>
                    <dd className="font-medium text-amber-300">{formatNumber(model.pricing.output)} crédits / M</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-400">Contexte</dt>
                    <dd className="text-slate-200">{formatTokens(model.context_window)}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-400">Réponse maximale</dt>
                    <dd className="text-slate-200">{formatTokens(model.max_output_tokens)}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
