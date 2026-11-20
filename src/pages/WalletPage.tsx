import TransactionList from '../components/TransactionList';
import WalletSummary from '../components/WalletSummary';

export default function WalletPage() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="text-3xl font-semibold">Portefeuille</h1>

      <section aria-labelledby="balance-title" className="mt-8 rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
        <h2 id="balance-title" className="sr-only">
          Solde
        </h2>
        <WalletSummary />
      </section>

      <section aria-labelledby="history-title" className="mt-6 rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
        <h2 id="history-title" className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-amber-400">
          Historique
        </h2>
        <TransactionList />
      </section>
    </main>
  );
}
