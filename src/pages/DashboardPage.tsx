import { useNavigate } from 'react-router-dom';
import Logo from '../components/Logo';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import { useCurrentUser, useLogout } from '../hooks/useAuth';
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
  const navigate = useNavigate();
  const { data: user } = useCurrentUser();
  const { contexts, active, select, isLoading, error } = useContexts();
  const logout = useLogout();

  const onLogout = async () => {
    await logout.mutateAsync();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="border-b border-slate-800">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <Logo size={36} />
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor="context" className="text-sm text-slate-400">
                Espace
              </label>
              <select
                id="context"
                value={active?.id ?? ''}
                onChange={(event) => select(event.target.value)}
                disabled={isLoading || contexts.length === 0}
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:outline-2 focus:outline-amber-400"
              >
                {contexts.map((context) => (
                  <option key={context.id} value={context.id}>
                    {context.label}
                  </option>
                ))}
              </select>
            </div>
            <Button variant="ghost" onClick={onLogout} loading={logout.isPending}>
              Se déconnecter
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        <h1 className="text-3xl font-semibold">Bonjour, {user?.name}</h1>
        <p className="mt-2 text-slate-400">{user?.email}</p>

        <div className="mt-8 space-y-4">
          {error ? <Alert>{describeError(toApiError(error))}</Alert> : null}
          {logout.error ? <Alert>{describeError(toApiError(logout.error))}</Alert> : null}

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
        </div>
      </main>
    </div>
  );
}
