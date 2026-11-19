import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <div className="mx-auto max-w-6xl px-6 py-16">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-amber-400">Erreur 404</p>
        <h1 className="mt-4 text-3xl font-semibold">Cette page est introuvable.</h1>
        <Link to="/" className="mt-6 inline-block text-amber-400 underline underline-offset-4">
          Retour à l'accueil
        </Link>
      </div>
    </main>
  );
}
