import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import { useSimulatePayment } from '../hooks/usePayments';
import { paymentSimulatorEnabled } from '../lib/checkout';
import { describeError } from '../lib/formErrors';
import { toApiError } from '../services/apiError';
import type { SimulatedOutcome } from '../types/payments';

/**
 * Page d'un faux prestataire de paiement pour tester la recharge sans compte marchand.
 * Disponible en développement uniquement (et refusée par le serveur en production).
 */
export default function RechargeSimulatorPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const paymentId = params.get('payment');
  const simulate = useSimulatePayment();

  if (!paymentSimulatorEnabled()) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-10">
        <Alert>Le simulateur de paiement n&apos;est pas disponible.</Alert>
      </main>
    );
  }

  if (!paymentId) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-10">
        <Alert>Aucun paiement à simuler.</Alert>
      </main>
    );
  }

  const choose = async (outcome: SimulatedOutcome) => {
    try {
      await simulate.mutateAsync({ id: paymentId, outcome });
      navigate(`/app/wallet/recharge/result?payment=${encodeURIComponent(paymentId)}`);
    } catch {
      // L'erreur est affichée ci-dessous ; on reste sur la page pour réessayer.
    }
  };

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <section className="rounded-2xl border border-dashed border-amber-400/60 bg-amber-400/5 p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-400">Simulateur de paiement : test uniquement</p>
        <h1 className="mt-2 text-2xl font-semibold">Page de l&apos;opérateur (simulée)</h1>
        <p className="mt-3 text-slate-300">
          Aucun argent réel n&apos;est utilisé. Choisissez la décision que prendrait l&apos;opérateur : le reste du parcours est identique à un vrai paiement.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button onClick={() => void choose('approved')} loading={simulate.isPending}>
            Simuler un paiement réussi
          </Button>
          <Button variant="ghost" onClick={() => void choose('declined')} disabled={simulate.isPending}>
            Simuler un refus
          </Button>
          <Button variant="ghost" onClick={() => void choose('canceled')} disabled={simulate.isPending}>
            Simuler une annulation
          </Button>
        </div>

        {simulate.error ? (
          <div className="mt-4">
            <Alert>{describeError(toApiError(simulate.error))}</Alert>
          </div>
        ) : null}

        <Link to="/app/wallet" className="mt-6 inline-block text-sm text-slate-400 underline underline-offset-4 hover:text-white">
          Annuler
        </Link>
      </section>
    </main>
  );
}
