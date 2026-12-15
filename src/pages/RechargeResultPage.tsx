import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import { pollConfig, usePayment } from '../hooks/usePayments';
import { useWallet } from '../hooks/useWallet';
import { describeError } from '../lib/formErrors';
import { formatAmount, formatCredits } from '../lib/format';
import { describePaymentOutcome } from '../lib/paymentErrors';
import { ApiError, toApiError } from '../services/apiError';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const tones = {
  success: 'border-emerald-500/40 bg-emerald-500/10',
  pending: 'border-slate-700 bg-slate-900/60',
  failure: 'border-red-500/40 bg-red-500/10',
} as const;

/**
 * Page où le prestataire ramène l'utilisateur. Elle ne croit JAMAIS ce que contient l'adresse (le prestataire y
 * ajoute parfois « status=approved ») : seul le statut relu auprès de notre serveur, qui l'a vérifié chez le
 * prestataire, fait foi.
 */
export default function RechargeResultPage() {
  const [params] = useSearchParams();
  const raw = params.get('payment');
  const paymentId = raw !== null && UUID.test(raw) ? raw : null;

  // Instant de fin du suivi automatique, fixé une fois à l'ouverture de la page.
  const [pollUntil] = useState(() => Date.now() + pollConfig.windowMs);
  const [pollingOver, setPollingOver] = useState(false);
  const payment = usePayment(paymentId, pollUntil);
  const wallet = useWallet();

  const pending = payment.data?.status === 'pending';
  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => setPollingOver(true), Math.max(0, pollUntil - Date.now()));

    return () => clearTimeout(timer);
  }, [pending, pollUntil]);

  if (paymentId === null) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-10">
        <Alert>Cette adresse ne désigne aucun paiement.</Alert>
        <Link to="/app/wallet" className="mt-4 inline-block text-amber-300 underline underline-offset-4">
          Retour au portefeuille
        </Link>
      </main>
    );
  }

  if (payment.isPending) {
    return <p className="mx-auto max-w-2xl px-6 py-10 text-slate-400">Chargement du paiement…</p>;
  }

  if (payment.error) {
    const notFound = payment.error instanceof ApiError && payment.error.status === 404;

    return (
      <main className="mx-auto max-w-2xl space-y-4 px-6 py-10">
        <Alert>{notFound ? "Ce paiement n'existe pas ou n'est pas disponible dans cet espace." : describeError(toApiError(payment.error))}</Alert>
        <div className="flex gap-4">
          {!notFound ? (
            <Button variant="ghost" onClick={() => void payment.refetch()}>
              Réessayer
            </Button>
          ) : null}
          <Link to="/app/wallet" className="self-center text-amber-300 underline underline-offset-4">
            Retour au portefeuille
          </Link>
        </div>
      </main>
    );
  }

  const data = payment.data;
  const outcome = describePaymentOutcome(data, pollingOver);

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <section className={`rounded-2xl border p-6 ${tones[outcome.tone]}`} aria-live="polite">
        <h1 className="text-2xl font-semibold">{outcome.title}</h1>
        <p role={outcome.tone === 'failure' ? 'alert' : 'status'} className="mt-3 text-slate-200">
          {outcome.detail}
        </p>

        <dl className="mt-6 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-slate-400">Montant</dt>
            <dd className="font-medium">{formatAmount(data.amount, data.currency)}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Opérateur</dt>
            <dd className="font-medium">{data.method.operator_name}</dd>
          </div>
          {data.status === 'succeeded' && wallet.data ? (
            <div>
              <dt className="text-slate-400">Nouveau solde</dt>
              <dd className="font-medium">{formatCredits(wallet.data.balance)}</dd>
            </div>
          ) : null}
          <div className="sm:col-span-2">
            <dt className="text-slate-400">Référence</dt>
            <dd className="break-all font-mono text-xs text-slate-300">{data.id}</dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          {data.status === 'succeeded' ? (
            <>
              <Link to="/app/chat" className="inline-flex rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-300">
                Discuter avec l&apos;IA
              </Link>
              <Link to="/app/wallet" className="text-sm text-slate-300 underline underline-offset-4 hover:text-white">
                Voir mon portefeuille
              </Link>
            </>
          ) : data.status === 'pending' ? (
            <>
              {pollingOver ? (
                <Button variant="ghost" onClick={() => void payment.refetch()}>
                  Actualiser
                </Button>
              ) : null}
              <Link to="/app/wallet" className="text-sm text-slate-300 underline underline-offset-4 hover:text-white">
                Retour au portefeuille
              </Link>
            </>
          ) : (
            <>
              <Link to="/app/wallet/recharge" className="inline-flex rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-300">
                Réessayer
              </Link>
              <Link to="/app/wallet" className="text-sm text-slate-300 underline underline-offset-4 hover:text-white">
                Retour au portefeuille
              </Link>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
