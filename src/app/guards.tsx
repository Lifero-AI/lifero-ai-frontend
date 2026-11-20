import { Navigate, Outlet, useLocation } from 'react-router-dom';
import FullScreenMessage from '../components/FullScreenMessage';
import { useCurrentUser } from '../hooks/useAuth';

/** Réservé aux utilisateurs connectés. L'autorisation réelle reste côté API. */
export function RequireAuth() {
  const { data: user, isPending, isError } = useCurrentUser();
  const location = useLocation();

  if (isPending) return <FullScreenMessage>Chargement…</FullScreenMessage>;
  if (isError) return <FullScreenMessage>Impossible de joindre le serveur. Réessayez plus tard.</FullScreenMessage>;
  if (!user) {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }

  return <Outlet />;
}

/** Pages d'accès (connexion, inscription) : inutiles à un utilisateur déjà connecté. */
export function GuestOnly() {
  const { data: user, isPending } = useCurrentUser();

  if (isPending) return <FullScreenMessage>Chargement…</FullScreenMessage>;
  if (user) return <Navigate to="/app" replace />;

  return <Outlet />;
}
