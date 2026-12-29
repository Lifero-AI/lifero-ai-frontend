import { useState } from 'react';
import AdminError from '../../components/admin/AdminError';
import ReasonField from '../../components/admin/ReasonField';
import StatusBadge from '../../components/admin/StatusBadge';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import { useAdminPaymentMethods, useDisablePaymentMethod, useEnablePaymentMethod, useSyncPaymentMethods } from '../../hooks/useAdmin';
import { describeAdminError, isValidReason } from '../../lib/adminErrors';
import { formatNumber } from '../../lib/format';
import { toApiError } from '../../services/apiError';
import type { AdminPaymentMethod } from '../../types/admin';

const statusLabel = { planned: 'Prévu', enabled: 'Activé', disabled: 'Désactivé' } as const;
const statusTone = { planned: 'neutral', enabled: 'good', disabled: 'warn' } as const;
const PROVIDERS = ['fedapay', 'simulator'];

type Editing = { id: string; mode: 'enable' | 'disable' } | null;

export default function AdminPaymentMethodsPage() {
  const { data, error, isPending } = useAdminPaymentMethods();
  const enable = useEnablePaymentMethod();
  const disable = useDisablePaymentMethod();
  const sync = useSyncPaymentMethods();
  const [editing, setEditing] = useState<Editing>(null);
  const [provider, setProvider] = useState('fedapay');
  const [min, setMin] = useState('');
  const [max, setMax] = useState('');
  const [reason, setReason] = useState('');
  const [syncReason, setSyncReason] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (error) return <AdminError error={error} />;
  if (isPending) return <p className="text-slate-400">Chargement…</p>;

  const countries = Object.values(
    data.reduce<Record<string, { code: string; name: string; methods: AdminPaymentMethod[] }>>((groups, method) => {
      (groups[method.country_code] ??= { code: method.country_code, name: method.country_name, methods: [] }).methods.push(method);
      return groups;
    }, {}),
  );

  const open = (method: AdminPaymentMethod, mode: 'enable' | 'disable') => {
    setEditing({ id: method.id, mode });
    setProvider(method.provider ?? 'fedapay');
    setMin(String(method.min_amount));
    setMax(String(method.max_amount));
    setReason('');
    setFormError(null);
    setNotice(null);
  };

  const run = async (action: () => Promise<unknown>, success: string) => {
    setFormError(null);
    try {
      await action();
      setEditing(null);
      setNotice(success);
    } catch (failure) {
      setFormError(describeAdminError(toApiError(failure)));
    }
  };

  const limitsValid = /^\d+$/.test(min) && /^\d+$/.test(max) && Number(min) >= 1 && Number(max) >= Number(min);

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold">Moyens de paiement</h1>
      <p className="text-sm text-slate-400">
        Un moyen n&apos;est proposé aux utilisateurs que s&apos;il est activé, en devise prise en charge, et si son prestataire est utilisable (clés présentes).
      </p>
      {formError ? <Alert>{formError}</Alert> : null}
      {notice ? (
        <p role="status" className="text-sm text-emerald-300">
          {notice}
        </p>
      ) : null}

      <div className="space-y-3">
        {countries.map((country) => (
          <details key={country.code} open={country.methods.some((m) => m.status !== 'planned')} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
            <summary className="cursor-pointer font-medium">
              {country.name} <span className="text-sm font-normal text-slate-500">({country.methods.length} opérateurs)</span>
            </summary>
            <ul className="mt-3 divide-y divide-slate-800">
              {country.methods.map((method) => (
                <li key={method.id} className="py-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="font-medium">{method.operator_name}</span>{' '}
                      <span className="text-slate-500">
                        · {method.currency} · {method.provider ?? 'sans prestataire'} · {formatNumber(method.min_amount)} à {formatNumber(method.max_amount)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge tone={statusTone[method.status]}>{statusLabel[method.status]}</StatusBadge>
                      <StatusBadge tone={method.offered ? 'good' : 'neutral'}>{method.offered ? 'Proposé' : 'Non proposé'}</StatusBadge>
                      {method.status === 'enabled' ? (
                        <Button variant="ghost" aria-label={`Désactiver ${method.operator_name} (${country.name})`} onClick={() => open(method, 'disable')}>
                          Désactiver
                        </Button>
                      ) : (
                        <Button variant="ghost" aria-label={`Activer ${method.operator_name} (${country.name})`} onClick={() => open(method, 'enable')}>
                          Activer
                        </Button>
                      )}
                    </div>
                  </div>

                  {editing?.id === method.id ? (
                    <div className="mt-3 space-y-3 rounded-lg border border-slate-700 p-4">
                      {editing.mode === 'enable' ? (
                        <div className="grid gap-3 sm:grid-cols-3">
                          <div>
                            <label htmlFor={`prov-${method.id}`} className="text-sm text-slate-200">
                              Prestataire
                            </label>
                            <select
                              id={`prov-${method.id}`}
                              value={provider}
                              onChange={(event) => setProvider(event.target.value)}
                              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                            >
                              {PROVIDERS.map((slug) => (
                                <option key={slug} value={slug}>
                                  {slug}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label htmlFor={`min-${method.id}`} className="text-sm text-slate-200">
                              Minimum (FCFA)
                            </label>
                            <input id={`min-${method.id}`} value={min} onChange={(event) => setMin(event.target.value)} inputMode="numeric" className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white" />
                          </div>
                          <div>
                            <label htmlFor={`max-${method.id}`} className="text-sm text-slate-200">
                              Maximum (FCFA)
                            </label>
                            <input id={`max-${method.id}`} value={max} onChange={(event) => setMax(event.target.value)} inputMode="numeric" className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white" />
                          </div>
                        </div>
                      ) : null}
                      <ReasonField value={reason} onChange={setReason} />
                      <div className="flex gap-3">
                        {editing.mode === 'enable' ? (
                          <Button
                            loading={enable.isPending}
                            disabled={!isValidReason(reason) || !limitsValid}
                            onClick={() =>
                              void run(
                                () => enable.mutateAsync({ id: method.id, provider, min_amount: Number(min), max_amount: Number(max), reason: reason.trim() }),
                                `${method.operator_name} activé.`,
                              )
                            }
                          >
                            Confirmer l&apos;activation
                          </Button>
                        ) : (
                          <Button
                            loading={disable.isPending}
                            disabled={!isValidReason(reason)}
                            onClick={() => void run(() => disable.mutateAsync({ id: method.id, reason: reason.trim() }), `${method.operator_name} désactivé.`)}
                          >
                            Confirmer la désactivation
                          </Button>
                        )}
                        <Button variant="ghost" onClick={() => setEditing(null)}>
                          Annuler
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>

      <section className="space-y-3 rounded-xl border border-slate-800 p-5" aria-labelledby="pm-sync">
        <h2 id="pm-sync" className="text-lg font-semibold">
          Enregistrer la matrice du cahier des charges
        </h2>
        <p className="text-sm text-slate-400">Ajoute les pays et opérateurs manquants. Ne change jamais l&apos;état d&apos;un moyen déjà enregistré.</p>
        <ReasonField value={syncReason} onChange={setSyncReason} />
        <Button
          loading={sync.isPending}
          disabled={!isValidReason(syncReason)}
          onClick={() => void run(async () => { await sync.mutateAsync(syncReason.trim()); setSyncReason(''); }, 'Matrice enregistrée.')}
        >
          Enregistrer
        </Button>
      </section>
    </div>
  );
}
