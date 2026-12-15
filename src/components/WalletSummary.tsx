import { Link } from 'react-router-dom';
import { useWallet } from '../hooks/useWallet';
import { describeError } from '../lib/formErrors';
import { formatCredits, formatNumber } from '../lib/format';
import { toApiError } from '../services/apiError';
import Alert from './ui/Alert';

export default function WalletSummary() {
  const { data: wallet, isPending, error, refetch } = useWallet();

  if (error) {
    const apiError = toApiError(error);
    return (
      <div className="space-y-3">
        <Alert>
          {apiError.status === 403
            ? "Vous n'avez pas accès au portefeuille de cet espace."
            : describeError(apiError)}
        </Alert>
        {apiError.status !== 403 ? (
          <button type="button" onClick={() => void refetch()} className="text-sm text-amber-400 underline underline-offset-4">
            Réessayer
          </button>
        ) : null}
      </div>
    );
  }

  if (isPending || !wallet) {
    return <p className="text-slate-400">Chargement du solde…</p>;
  }

  return (
    <div>
      <p className="text-sm text-slate-400">Solde</p>
      <p className="mt-1 text-4xl font-semibold text-white" data-testid="wallet-balance">
        {formatCredits(wallet.balance)}
      </p>
      <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-sm">
        <div>
          <dt className="text-slate-400">Disponibles</dt>
          <dd className="font-medium text-slate-100">{formatNumber(wallet.available)}</dd>
        </div>
        <div>
          <dt className="text-slate-400">Réservés (appels en cours)</dt>
          <dd className="font-medium text-slate-100">{formatNumber(wallet.reserved)}</dd>
        </div>
      </dl>
      {wallet.status === 'active' ? (
        <Link
          to="/app/wallet/recharge"
          className="mt-5 inline-flex rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
        >
          Recharger mon portefeuille
        </Link>
      ) : null}
      {wallet.status !== 'active' ? (
        <p className="mt-4 text-sm text-amber-300">
          Ce portefeuille est {wallet.status === 'frozen' ? 'gelé' : 'fermé'} : aucune opération n'est possible.
        </p>
      ) : null}
    </div>
  );
}
