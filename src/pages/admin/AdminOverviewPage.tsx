import { Link } from 'react-router-dom';
import AdminError from '../../components/admin/AdminError';
import StatusBadge from '../../components/admin/StatusBadge';
import { useOverview } from '../../hooks/useAdmin';
import { formatDateTime, formatNumber } from '../../lib/format';
import type { Overview } from '../../types/admin';

type Todo = { text: string; to?: string; cta?: string };

/** Ce qui empêche de vendre ou demande l'attention de l'exploitant, déduit de l'état de la plateforme. */
function todos(data: Overview): Todo[] {
  const list: Todo[] = [];
  if (!data.exchange_rate.valid) {
    list.push({ text: `Aucun taux de change valide (moins de ${data.exchange_rate.max_age_hours} h) : aucun modèle n'est proposé.`, to: '/admin/exchange-rate', cta: 'Publier un taux' });
  }
  if (data.catalog.models_active === 0 || data.catalog.providers.every((p) => !p.configured)) {
    list.push({ text: "Aucun modèle utilisable : activez un modèle et vérifiez que la clé d'un fournisseur est présente.", to: '/admin/models', cta: 'Voir les modèles' });
  }
  if (data.payments.methods_enabled === 0) {
    list.push({ text: "Aucun moyen de paiement n'est activé : personne ne peut recharger.", to: '/admin/payment-methods', cta: 'Activer un moyen' });
  }
  if (data.payments.amount_mismatch_30d > 0) {
    list.push({ text: `${data.payments.amount_mismatch_30d} paiement(s) avec un montant différent du montant demandé (30 jours) : à examiner chez le prestataire.` });
  }
  if ((data.queue.failed_jobs ?? 0) > 0) {
    list.push({ text: `${data.queue.failed_jobs} tâche(s) échouée(s) dans la file (e-mails non envoyés ?).` });
  }
  const failures = data.deploy_checks.filter((check) => check.status === 'fail').length;
  if (failures > 0) {
    list.push({ text: `${failures} contrôle(s) de configuration en échec (voir plus bas).` });
  }

  return list;
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <dt className="text-xs uppercase tracking-wide text-slate-400">{label}</dt>
      <dd className="mt-1 text-xl font-semibold">{value}</dd>
      {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

const checkTone = { ok: 'good', warn: 'warn', fail: 'bad' } as const;
const checkLabel = { ok: 'OK', warn: 'Attention', fail: 'Échec' } as const;

export default function AdminOverviewPage() {
  const { data, error, isPending } = useOverview();

  if (error) return <AdminError error={error} />;
  if (isPending) return <p className="text-slate-400">Chargement…</p>;

  const actions = todos(data);

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold">Vue d&apos;ensemble</h1>

      {actions.length > 0 ? (
        <section aria-labelledby="todo-title" className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-5">
          <h2 id="todo-title" className="font-semibold text-amber-100">
            À traiter
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-amber-50">
            {actions.map((todo) => (
              <li key={todo.text} className="flex flex-wrap items-center gap-3">
                <span>{todo.text}</span>
                {todo.to ? (
                  <Link to={todo.to} className="font-medium text-amber-300 underline underline-offset-4">
                    {todo.cta}
                  </Link>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <p role="status" className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-100">
          Tout est en ordre : la plateforme peut vendre.
        </p>
      )}

      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Taux USD/XOF"
          value={data.exchange_rate.rate ? `${data.exchange_rate.rate}` : 'Aucun'}
          hint={data.exchange_rate.effective_from ? `${data.exchange_rate.valid ? 'Valide' : 'Périmé'} · publié le ${formatDateTime(data.exchange_rate.effective_from)}` : undefined}
        />
        <Stat label="Modèles actifs" value={`${data.catalog.models_active} / ${data.catalog.models_total}`} hint={data.catalog.providers.map((p) => `${p.name} ${p.configured ? '✓' : '✗ clé absente'}`).join(' · ')} />
        <Stat
          label="Paiements en attente"
          value={String(data.payments.pending)}
          hint={data.payments.oldest_pending_minutes !== null ? `le plus ancien : ${data.payments.oldest_pending_minutes} min` : `${data.payments.methods_enabled} moyen(s) activé(s)`}
        />
        <Stat label="Comptes" value={formatNumber(data.accounts.total)} hint={`${data.accounts.verified} vérifiés · ${data.accounts.administrators} administrateur(s)`} />
      </dl>

      <section aria-labelledby="checks-title">
        <h2 id="checks-title" className="text-lg font-semibold">
          Configuration du serveur
        </h2>
        <ul className="mt-3 divide-y divide-slate-800 rounded-xl border border-slate-800">
          {data.deploy_checks.map((check) => (
            <li key={check.title} className="px-4 py-3 text-sm">
              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge tone={checkTone[check.status]}>{checkLabel[check.status]}</StatusBadge>
                <span className="font-medium">{check.title}</span>
              </div>
              <p className="mt-1 text-slate-400">{check.detail}</p>
              {check.remedy && check.status !== 'ok' ? <p className="mt-1 text-amber-200">À faire : {check.remedy}</p> : null}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
