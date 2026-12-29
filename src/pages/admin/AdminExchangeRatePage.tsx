import { useState } from 'react';
import AdminError from '../../components/admin/AdminError';
import ReasonField from '../../components/admin/ReasonField';
import StatusBadge from '../../components/admin/StatusBadge';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import { useAdminExchangeRate, usePublishExchangeRate } from '../../hooks/useAdmin';
import { describeAdminError, isValidReason } from '../../lib/adminErrors';
import { formatDateTime } from '../../lib/format';
import { toApiError } from '../../services/apiError';

export default function AdminExchangeRatePage() {
  const { data, error, isPending } = useAdminExchangeRate();
  const publish = usePublishExchangeRate();
  const [rate, setRate] = useState('');
  const [reason, setReason] = useState('');
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  if (error) return <AdminError error={error} />;
  if (isPending) return <p className="text-slate-400">Chargement…</p>;

  const valid = /^\d{1,6}(\.\d{1,6})?$/.test(rate.trim()) && isValidReason(reason) && (!needsConfirmation || confirmed);

  const submit = async () => {
    setFormError(null);
    setDone(null);
    try {
      const published = await publish.mutateAsync({ rate: rate.trim(), reason: reason.trim(), confirm_large_change: confirmed });
      setDone(`Taux publié : 1 USD = ${published.rate} XOF.`);
      setRate('');
      setReason('');
      setNeedsConfirmation(false);
      setConfirmed(false);
    } catch (failure) {
      const apiError = toApiError(failure);
      // Un écart de plus de 25 % est probablement une faute de frappe : on demande une confirmation explicite.
      if (apiError.code === 'exchange_rate_jump') setNeedsConfirmation(true);
      setFormError(describeAdminError(apiError));
    }
  };

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold">Taux de change USD/XOF</h1>

      <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5" aria-label="Taux courant">
        {data.current ? (
          <>
            <p className="text-3xl font-semibold">1 USD = {data.current.rate} XOF</p>
            <p className="mt-2 flex flex-wrap items-center gap-3 text-sm text-slate-400">
              <StatusBadge tone={data.valid ? 'good' : 'bad'}>{data.valid ? 'Valide' : 'Périmé'}</StatusBadge>
              <span>Publié le {formatDateTime(data.current.effective_from)} ({data.current.age_hours} h)</span>
            </p>
            {!data.valid ? <p className="mt-3 text-sm text-red-200">Ce taux a plus de {data.max_age_hours} h : aucun modèle n&apos;est proposé tant qu&apos;un nouveau n&apos;est pas publié.</p> : null}
          </>
        ) : (
          <p className="text-slate-300">Aucun taux publié : aucun modèle n&apos;est proposé.</p>
        )}
      </section>

      <form
        className="space-y-4 rounded-xl border border-slate-800 p-5"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <h2 className="text-lg font-semibold">Publier un nouveau taux</h2>
        <p className="text-sm text-slate-400">
          Le taux est valable {data.max_age_hours} h. Un écart de plus de {data.max_jump_percent} % avec le taux précédent demande une confirmation explicite.
        </p>
        {formError ? <Alert>{formError}</Alert> : null}
        {done ? (
          <p role="status" className="text-sm text-emerald-300">
            {done}
          </p>
        ) : null}
        <div>
          <label htmlFor="fx-rate" className="text-sm font-medium text-slate-200">
            1 USD vaut combien de XOF ?
          </label>
          <input
            id="fx-rate"
            value={rate}
            onChange={(event) => setRate(event.target.value)}
            inputMode="decimal"
            placeholder="612.45"
            className="mt-1 block w-full max-w-xs rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-white focus:outline-2 focus:outline-amber-400"
          />
        </div>
        <ReasonField value={reason} onChange={setReason} />
        {needsConfirmation ? (
          <label className="flex items-start gap-2 text-sm text-amber-100">
            <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} className="mt-1" />
            Je confirme ce changement important du taux.
          </label>
        ) : null}
        <Button type="submit" loading={publish.isPending} disabled={!valid}>
          Publier le taux
        </Button>
      </form>

      <section aria-labelledby="fx-history">
        <h2 id="fx-history" className="text-lg font-semibold">
          Historique
        </h2>
        <table className="mt-3 w-full text-left text-sm">
          <thead className="text-xs uppercase text-slate-400">
            <tr>
              <th className="py-2">Taux</th>
              <th>Publié le</th>
              <th>Source</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {data.history.map((entry) => (
              <tr key={entry.id}>
                <td className="py-2 font-mono">{entry.rate}</td>
                <td>{formatDateTime(entry.effective_from)}</td>
                <td className="text-slate-400">{entry.source}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
