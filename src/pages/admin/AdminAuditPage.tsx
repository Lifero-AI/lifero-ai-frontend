import { useState } from 'react';
import AdminError from '../../components/admin/AdminError';
import Button from '../../components/ui/Button';
import { useAuditLogs } from '../../hooks/useAdmin';
import { formatDateTime } from '../../lib/format';

const FAMILIES: { value: string; label: string }[] = [
  { value: '', label: 'Toutes les actions' },
  { value: 'mfa.*', label: 'Double authentification' },
  { value: 'admin.*', label: 'Droits d\'administrateur' },
  { value: 'exchange_rate.*', label: 'Taux de change' },
  { value: 'catalog.*', label: 'Catalogue' },
  { value: 'model.*', label: 'Modèles' },
  { value: 'payment_method*', label: 'Moyens de paiement' },
];

export default function AdminAuditPage() {
  const [action, setAction] = useState('');
  const { data, error, isPending, hasNextPage, fetchNextPage, isFetchingNextPage } = useAuditLogs(action);

  const entries = data?.pages.flatMap((page) => page.entries) ?? [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Journal d&apos;audit</h1>
      <p className="text-sm text-slate-400">Chaque action d&apos;administration y est enregistrée. Le journal est en écriture seule : aucune ligne ne peut être modifiée ni supprimée.</p>

      <div>
        <label htmlFor="audit-family" className="text-sm text-slate-200">
          Filtrer
        </label>
        <select
          id="audit-family"
          value={action}
          onChange={(event) => setAction(event.target.value)}
          className="ml-3 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
        >
          {FAMILIES.map((family) => (
            <option key={family.value} value={family.value}>
              {family.label}
            </option>
          ))}
        </select>
      </div>

      {error ? (
        <AdminError error={error} />
      ) : isPending ? (
        <p className="text-slate-400">Chargement…</p>
      ) : entries.length === 0 ? (
        <p className="text-slate-400">Aucune entrée.</p>
      ) : (
        <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800">
          {entries.map((entry) => (
            <li key={entry.id} className="px-4 py-3 text-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-mono text-amber-200">{entry.action}</span>
                <span className="text-xs text-slate-500">{formatDateTime(entry.created_at)}</span>
              </div>
              <p className="mt-1 text-slate-300">
                {entry.actor ? `${entry.actor.name} (${entry.actor.email})` : 'Système'}
                {entry.target_type ? ` · ${entry.target_type}${entry.target_id ? ` ${entry.target_id}` : ''}` : ''}
              </p>
              {entry.reason ? <p className="mt-1 text-slate-400">Motif : {entry.reason}</p> : null}
              {entry.metadata ? (
                <details className="mt-1 text-xs text-slate-500">
                  <summary className="cursor-pointer">Détails</summary>
                  <pre className="mt-1 overflow-x-auto rounded bg-slate-950 p-2">{JSON.stringify(entry.metadata, null, 2)}</pre>
                  {entry.ip ? <p className="mt-1">Adresse IP : {entry.ip}</p> : null}
                </details>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      {hasNextPage ? (
        <Button variant="ghost" onClick={() => void fetchNextPage()} loading={isFetchingNextPage}>
          Charger plus
        </Button>
      ) : null}
    </div>
  );
}
