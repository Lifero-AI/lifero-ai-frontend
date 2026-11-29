import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useConversations, useDeleteConversation } from '../../hooks/useConversations';
import { describeError } from '../../lib/formErrors';
import { formatDateTime } from '../../lib/format';
import { toApiError } from '../../services/apiError';
import Alert from '../ui/Alert';
import Button from '../ui/Button';

type Props = { currentId?: string; onNavigate?: () => void };

export default function ConversationList({ currentId, onNavigate }: Props) {
  const navigate = useNavigate();
  const { data, isPending, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useConversations();
  const remove = useDeleteConversation();
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const conversations = data?.pages.flatMap((page) => page.conversations) ?? [];

  const confirmDelete = async (id: string) => {
    try {
      await remove.mutateAsync(id);
      setConfirmId(null);
      if (id === currentId) navigate('/app/chat', { replace: true });
    } catch {
      // L'erreur est affichée sous la liste ; la confirmation reste ouverte pour réessayer.
    }
  };

  return (
    <nav aria-label="Conversations" className="flex h-full min-h-0 flex-col gap-3">
      <Link
        to="/app/chat"
        onClick={onNavigate}
        className="rounded-lg border border-amber-400/60 px-4 py-2.5 text-center text-sm font-semibold text-amber-300 hover:bg-amber-400/10 focus-visible:outline-2 focus-visible:outline-amber-400"
      >
        Nouvelle conversation
      </Link>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {error ? (
          <div className="space-y-2">
            <Alert>{describeError(toApiError(error))}</Alert>
            <Button variant="ghost" onClick={() => void refetch()}>
              Réessayer
            </Button>
          </div>
        ) : isPending ? (
          <p className="px-1 text-sm text-slate-400">Chargement…</p>
        ) : conversations.length === 0 ? (
          <p className="px-1 text-sm text-slate-400">Aucune conversation pour le moment.</p>
        ) : (
          <ul className="space-y-1">
            {conversations.map((conversation) => {
              const title = conversation.title ?? 'Nouvelle conversation';

              if (confirmId === conversation.id) {
                return (
                  <li key={conversation.id} className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm">
                    <p className="text-red-100">Supprimer définitivement « {title} » et tous ses messages ?</p>
                    <div className="mt-3 flex gap-2">
                      <Button onClick={() => void confirmDelete(conversation.id)} loading={remove.isPending} className="!bg-red-500 !text-white hover:!bg-red-400">
                        Supprimer
                      </Button>
                      <Button variant="ghost" onClick={() => setConfirmId(null)} disabled={remove.isPending}>
                        Annuler
                      </Button>
                    </div>
                  </li>
                );
              }

              return (
                <li key={conversation.id} className="group flex items-center gap-1">
                  <NavLink
                    to={`/app/chat/${conversation.id}`}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `min-w-0 flex-1 rounded-lg px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-amber-400 ${isActive ? 'bg-slate-800 text-white' : 'text-slate-300 hover:bg-slate-800/60'}`
                    }
                  >
                    <span className="block truncate">{title}</span>
                    <span className="block text-xs text-slate-500">{formatDateTime(conversation.last_message_at ?? conversation.created_at)}</span>
                  </NavLink>
                  <button
                    type="button"
                    onClick={() => setConfirmId(conversation.id)}
                    aria-label={`Supprimer la conversation « ${title} »`}
                    className="shrink-0 rounded px-2 py-1 text-xs text-slate-500 hover:text-red-300 focus-visible:outline-2 focus-visible:outline-amber-400"
                  >
                    Supprimer
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {remove.error ? (
          <div className="mt-3">
            <Alert>{describeError(toApiError(remove.error))}</Alert>
          </div>
        ) : null}

        {hasNextPage ? (
          <div className="mt-3">
            <Button variant="ghost" onClick={() => void fetchNextPage()} loading={isFetchingNextPage}>
              Charger plus
            </Button>
          </div>
        ) : null}
      </div>
    </nav>
  );
}
