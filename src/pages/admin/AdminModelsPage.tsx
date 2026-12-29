import { useState } from 'react';
import AdminError from '../../components/admin/AdminError';
import ReasonField from '../../components/admin/ReasonField';
import StatusBadge from '../../components/admin/StatusBadge';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import { useAdminModels, useSetModelStatus, useSyncCatalog } from '../../hooks/useAdmin';
import { describeAdminError, isValidReason } from '../../lib/adminErrors';
import { formatNumber } from '../../lib/format';
import { toApiError } from '../../services/apiError';

export default function AdminModelsPage() {
  const { data, error, isPending } = useAdminModels();
  const setStatus = useSetModelStatus();
  const sync = useSyncCatalog();
  const [editing, setEditing] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [syncReason, setSyncReason] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (error) return <AdminError error={error} />;
  if (isPending) return <p className="text-slate-400">Chargement…</p>;

  const change = async (slug: string, status: 'active' | 'disabled') => {
    setFormError(null);
    try {
      await setStatus.mutateAsync({ slug, status, reason: reason.trim() });
      setEditing(null);
      setReason('');
      setNotice(status === 'active' ? 'Modèle activé.' : 'Modèle désactivé : il ne sera plus proposé, même après une synchronisation du catalogue.');
    } catch (failure) {
      setFormError(describeAdminError(toApiError(failure)));
    }
  };

  const runSync = async () => {
    setFormError(null);
    try {
      await sync.mutateAsync(syncReason.trim());
      setSyncReason('');
      setNotice('Catalogue synchronisé.');
    } catch (failure) {
      setFormError(describeAdminError(toApiError(failure)));
    }
  };

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold">Modèles</h1>
      {formError ? <Alert>{formError}</Alert> : null}
      {notice ? (
        <p role="status" className="text-sm text-emerald-300">
          {notice}
        </p>
      ) : null}

      <ul className="space-y-3">
        {data.map((model) => (
          <li key={model.slug} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-medium">{model.display_name}</p>
                <p className="text-xs text-slate-500">{model.slug}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge tone={model.available ? 'good' : 'neutral'}>{model.available ? 'Proposé aux clients' : 'Non proposé'}</StatusBadge>
                <StatusBadge tone={model.status === 'active' ? 'good' : 'warn'}>{model.status === 'active' ? 'Actif' : model.status === 'disabled' ? 'Désactivé' : 'Obsolète'}</StatusBadge>
                <StatusBadge tone={model.provider.configured ? 'good' : 'bad'}>{model.provider.configured ? `${model.provider.name} : clé présente` : `${model.provider.name} : clé absente`}</StatusBadge>
              </div>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              {model.pricing
                ? `Fournisseur : entrée ${model.pricing.input_usd_per_mtok} $ · sortie ${model.pricing.output_usd_per_mtok} $ par million de jetons · marge ${model.pricing.margin_bps / 100} %`
                : 'Aucun tarif publié'}{' '}
              · contexte {formatNumber(model.context_window)} jetons
            </p>

            {editing === model.slug ? (
              <div className="mt-4 space-y-3">
                <ReasonField value={reason} onChange={setReason} />
                <div className="flex gap-3">
                  <Button
                    onClick={() => void change(model.slug, model.status === 'active' ? 'disabled' : 'active')}
                    loading={setStatus.isPending}
                    disabled={!isValidReason(reason)}
                  >
                    {model.status === 'active' ? 'Confirmer la désactivation' : "Confirmer l'activation"}
                  </Button>
                  <Button variant="ghost" onClick={() => setEditing(null)}>
                    Annuler
                  </Button>
                </div>
              </div>
            ) : model.status !== 'deprecated' ? (
              <div className="mt-3">
                <Button
                  variant="ghost"
                  aria-label={`${model.status === 'active' ? 'Désactiver' : 'Activer'} ${model.display_name}`}
                  onClick={() => {
                    setEditing(model.slug);
                    setReason('');
                    setNotice(null);
                  }}
                >
                  {model.status === 'active' ? 'Désactiver' : 'Activer'}
                </Button>
              </div>
            ) : null}
          </li>
        ))}
      </ul>

      <section className="space-y-3 rounded-xl border border-slate-800 p-5" aria-labelledby="sync-title">
        <h2 id="sync-title" className="text-lg font-semibold">
          Synchroniser le catalogue
        </h2>
        <p className="text-sm text-slate-400">Applique la configuration des fournisseurs, modèles et tarifs. Ne réactive jamais un modèle désactivé ici.</p>
        <ReasonField value={syncReason} onChange={setSyncReason} />
        <Button onClick={() => void runSync()} loading={sync.isPending} disabled={!isValidReason(syncReason)}>
          Synchroniser
        </Button>
      </section>
    </div>
  );
}
