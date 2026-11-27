import { formatNumber } from '../../lib/format';
import type { AiModel } from '../../types/catalog';

type Props = { models: AiModel[]; value: string | null; onChange: (id: string) => void; disabled?: boolean };

export default function ModelSelect({ models, value, onChange, disabled }: Props) {
  const current = models.find((model) => model.id === value);

  return (
    <div className="min-w-0">
      <label htmlFor="chat-model" className="sr-only">
        Modèle
      </label>
      <select
        id="chat-model"
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled || models.length === 0}
        className="max-w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:outline-2 focus:outline-amber-400"
      >
        {models.map((model) => (
          <option key={model.id} value={model.id}>
            {model.display_name}
          </option>
        ))}
      </select>
      {current ? (
        <p className="mt-1 text-xs text-slate-400">
          Entrée {formatNumber(current.pricing.input)} · sortie {formatNumber(current.pricing.output)} crédits / M jetons · 1 crédit minimum
        </p>
      ) : null}
    </div>
  );
}
