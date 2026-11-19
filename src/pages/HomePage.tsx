import { Link } from 'react-router-dom';
import Logo from '../components/Logo';
import { useCurrentUser } from '../hooks/useAuth';

export default function HomePage() {
  const { data: user } = useCurrentUser();

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <div className="mx-auto flex max-w-6xl flex-col items-start px-6 py-16">
        <Logo size={56} />
        <h1 className="mt-10 text-4xl font-semibold">Votre espace d'intelligence artificielle.</h1>
        <p className="mt-4 max-w-2xl text-slate-300">
          Un compte unique, un portefeuille de crédits et plusieurs modèles d'IA, avec un paiement adapté à votre pays.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          {user ? (
            <Link to="/app" className="rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-300">
              Ouvrir mon espace
            </Link>
          ) : (
            <>
              <Link to="/register" className="rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-300">
                Créer un compte
              </Link>
              <Link to="/login" className="rounded-lg border border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800">
                Se connecter
              </Link>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
