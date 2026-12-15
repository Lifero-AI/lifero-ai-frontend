import RechargeForm from '../components/payments/RechargeForm';

export default function RechargePage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="text-3xl font-semibold">Recharger mon portefeuille</h1>
      <p className="mt-2 text-slate-400">Payez en FCFA avec votre Mobile Money : vos crédits sont ajoutés dès que l&apos;opérateur confirme.</p>
      <section className="mt-8 rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
        <RechargeForm />
      </section>
    </main>
  );
}
