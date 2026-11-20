import { useTransactions } from '../hooks/useWallet';
import { describeError } from '../lib/formErrors';
import { formatDateTime, formatNumber, transactionLabels } from '../lib/format';
import { toApiError } from '../services/apiError';
import Alert from './ui/Alert';
import Button from './ui/Button';

export default function TransactionList() {
  const { data, isPending, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useTransactions();

  if (error) {
    const apiError = toApiError(error);
    return (
      <div className="space-y-3">
        <Alert>
          {apiError.status === 403
            ? "Vous n'avez pas accès à l'historique de cet espace."
            : describeError(apiError)}
        </Alert>
        {apiError.status !== 403 ? (
          <Button variant="ghost" onClick={() => void refetch()}>
            Réessayer
          </Button>
        ) : null}
      </div>
    );
  }

  if (isPending) return <p className="text-slate-400">Chargement de l'historique…</p>;

  const transactions = data.pages.flatMap((page) => page.transactions);

  if (transactions.length === 0) {
    return <p className="text-slate-400">Aucune transaction pour le moment.</p>;
  }

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[32rem] text-left text-sm">
          <caption className="sr-only">Historique des transactions de crédits</caption>
          <thead className="text-slate-400">
            <tr className="border-b border-slate-800">
              <th scope="col" className="py-2 pr-4 font-medium">Date</th>
              <th scope="col" className="py-2 pr-4 font-medium">Opération</th>
              <th scope="col" className="py-2 pr-4 text-right font-medium">Montant</th>
              <th scope="col" className="py-2 text-right font-medium">Solde après</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((transaction) => {
              const credit = transaction.direction === 'credit';
              return (
                <tr key={transaction.id} className="border-b border-slate-800/60">
                  <td className="whitespace-nowrap py-3 pr-4 text-slate-300">{formatDateTime(transaction.created_at)}</td>
                  <td className="py-3 pr-4">
                    <span className="text-slate-100">{transactionLabels[transaction.type]}</span>
                    {transaction.description ? (
                      <span className="block text-xs text-slate-400">{transaction.description}</span>
                    ) : null}
                  </td>
                  <td className={`whitespace-nowrap py-3 pr-4 text-right font-medium ${credit ? 'text-emerald-400' : 'text-slate-200'}`}>
                    <span className="sr-only">{credit ? 'Crédit' : 'Débit'} </span>
                    {credit ? '+' : '−'}
                    {formatNumber(transaction.amount)}
                  </td>
                  <td className="whitespace-nowrap py-3 text-right text-slate-300">{formatNumber(transaction.balance_after)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {hasNextPage ? (
        <div className="mt-4">
          <Button variant="ghost" onClick={() => void fetchNextPage()} loading={isFetchingNextPage}>
            Charger plus
          </Button>
        </div>
      ) : null}
    </div>
  );
}
