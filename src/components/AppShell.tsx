import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useCurrentUser, useLogout } from '../hooks/useAuth';
import { useContexts } from '../hooks/useContexts';
import EmailVerificationBanner from './EmailVerificationBanner';
import Logo from './Logo';
import Button from './ui/Button';

const navClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-slate-800 text-white' : 'text-slate-300 hover:bg-slate-800/60'}`;

/** Cadre commun des pages connectées : navigation, sélecteur d'espace et déconnexion. */
export default function AppShell() {
  const navigate = useNavigate();
  const { contexts, active, select, isLoading } = useContexts();
  const logout = useLogout();
  const { data: me } = useCurrentUser();

  const onLogout = async () => {
    await logout.mutateAsync();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="border-b border-slate-800">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex flex-wrap items-center gap-6">
            <Logo size={36} />
            <nav aria-label="Navigation principale" className="flex gap-1">
              <NavLink to="/app" end className={navClass}>
                Accueil
              </NavLink>
              <NavLink to="/app/chat" className={navClass}>
                Chat
              </NavLink>
              <NavLink to="/app/wallet" className={navClass}>
                Portefeuille
              </NavLink>
              <NavLink to="/app/models" className={navClass}>
                Modèles
              </NavLink>
              {me?.is_platform_admin ? (
                <NavLink to="/admin" className={navClass}>
                  Administration
                </NavLink>
              ) : null}
            </nav>
          </div>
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

      <EmailVerificationBanner />

      <Outlet />
    </div>
  );
}
