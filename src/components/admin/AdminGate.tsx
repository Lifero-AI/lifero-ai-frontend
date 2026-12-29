import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useLockMfa, useMfaStatus } from '../../hooks/useAdmin';
import { useCurrentUser } from '../../hooks/useAuth';
import { describeAdminError } from '../../lib/adminErrors';
import { formatDateTime } from '../../lib/format';
import { toApiError } from '../../services/apiError';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import MfaEnrollPanel from './MfaEnrollPanel';
import MfaVerifyPanel from './MfaVerifyPanel';

const links: { to: string; label: string; end?: boolean }[] = [
  { to: '/admin', label: "Vue d'ensemble", end: true },
  { to: '/admin/exchange-rate', label: 'Taux de change' },
  { to: '/admin/models', label: 'Modèles' },
  { to: '/admin/payment-methods', label: 'Paiements' },
  { to: '/admin/audit', label: "Journal d'audit" },
];

const navClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-1.5 text-sm ${isActive ? 'bg-slate-800 text-white' : 'text-slate-300 hover:bg-slate-800/60'}`;

/**
 * Porte de la console : administrateur de plateforme, puis double authentification (activation si besoin, vérification
 * valable 30 minutes). Rien de la console n'est affiché avant cela ; le serveur applique les mêmes règles.
 */
export default function AdminGate() {
  const queryClient = useQueryClient();
  const user = useCurrentUser();
  const isAdmin = user.data?.is_platform_admin === true;
  const mfa = useMfaStatus(isAdmin);
  const lock = useLockMfa();
  const verifiedUntil = mfa.data?.verified_until ?? null;

  // La fenêtre de vérification se referme toute seule : on revient à l'écran de vérification à l'heure dite.
  useEffect(() => {
    if (!verifiedUntil) return;
    const wait = Math.max(0, new Date(verifiedUntil).getTime() - Date.now());
    const timer = setTimeout(() => void queryClient.invalidateQueries({ queryKey: ['admin', 'mfa'] }), wait + 500);

    return () => clearTimeout(timer);
  }, [verifiedUntil, queryClient]);

  if (user.isPending) {
    return <p className="mx-auto max-w-3xl px-6 py-10 text-slate-400">Chargement…</p>;
  }

  if (!isAdmin) {
    return (
      <main className="mx-auto max-w-xl space-y-4 px-6 py-10">
        <Alert>Cet espace est réservé aux administrateurs de la plateforme.</Alert>
        <Link to="/app" className="text-amber-300 underline underline-offset-4">
          Retour à l&apos;application
        </Link>
      </main>
    );
  }

  if (mfa.isPending) {
    return <p className="mx-auto max-w-3xl px-6 py-10 text-slate-400">Chargement…</p>;
  }

  if (mfa.error) {
    return (
      <main className="mx-auto max-w-xl space-y-4 px-6 py-10">
        <Alert>{describeAdminError(toApiError(mfa.error))}</Alert>
        <Button variant="ghost" onClick={() => void mfa.refetch()}>
          Réessayer
        </Button>
      </main>
    );
  }

  if (!mfa.data.enrolled) {
    return (
      <main className="px-6 py-10">
        <MfaEnrollPanel />
      </main>
    );
  }

  if (!mfa.data.verified) {
    return (
      <main className="px-6 py-10">
        <MfaVerifyPanel />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <nav aria-label="Console d'administration" className="flex flex-wrap gap-1">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={navClass}>
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-3 text-xs text-slate-400">
          {verifiedUntil ? <span>Vérifié jusqu&apos;à {formatDateTime(verifiedUntil)}</span> : null}
          <Button variant="ghost" onClick={() => void lock.mutateAsync()} loading={lock.isPending}>
            Verrouiller
          </Button>
        </div>
      </div>
      <div className="mt-6">
        <Outlet />
      </div>
    </main>
  );
}
