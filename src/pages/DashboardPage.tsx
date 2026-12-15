import { Link } from 'react-router-dom';
import WalletSummary from '../components/WalletSummary';
import Alert from '../components/ui/Alert';
import { useCurrentUser } from '../hooks/useAuth';
import { useContexts } from '../hooks/useContexts';
import { describeError } from '../lib/formErrors';
import { toApiError } from '../services/apiError';

const roleLabels: Record<string, string> = {
  owner: 'Propriétaire',
  admin: 'Administrateur',
  billing_manager: 'Responsable facturation',
  developer: 'Développeur',
  member: 'Membre',
  viewer: 'Lecteur',
};

export default function DashboardPage() {
  const { data: user } = useCurrentUser();
  const { active, isLoading, error } = useContexts();

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="text-3xl font-semibold">Bonjour, {user?.name}</h1>
      <p className="mt-2 text-slate-400">{user?.email}</p>

      <div className="mt-8 space-y-4">
        {error ? <Alert>{describeError(toApiError(error))}</Alert> : null}

        <section aria-labelledby="active-context" className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
          <h2 id="active-context" className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-400">
            Espace actif
          </h2>
          {active ? (
            <p className="mt-3 text-lg">
              {active.label}
              <span className="ml-3 rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-300">
                {active.type === 'personal' ? 'Personnel' : (roleLabels[active.role] ?? active.role)}
              </span>
            </p>
          ) : (
            <p className="mt-3 text-slate-400">{isLoading ? 'Chargement…' : 'Aucun espace disponible.'}</p>
          )}
          {user && !user.email_verified ? (
            <p className="mt-4 text-sm text-slate-400">Adresse e-mail non vérifiée.</p>
          ) : null}
        </section>

        <section aria-labelledby="chat-title" className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
          <h2 id="chat-title" className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-400">
            Intelligence artificielle
          </h2>
          <p className="mt-3 text-slate-300">Posez une question à l'un des modèles disponibles ; chaque réponse affiche son prix en crédits.</p>
          <Link
            to="/app/chat"
            className="mt-4 inline-block rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-300"
          >
            Démarrer une conversation
          </Link>
        </section>

        <section aria-labelledby="wallet-title" className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
          <div className="flex items-center justify-between gap-4">
            <h2 id="wallet-title" className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-400">
              Crédits
            </h2>
            <Link to="/app/wallet" className="text-sm text-amber-400 underline underline-offset-4">
              Voir l'historique
            </Link>
          </div>
          <div className="mt-4">
            <WalletSummary />
          </div>
        </section>
      </div>
    </main>
  );
}
