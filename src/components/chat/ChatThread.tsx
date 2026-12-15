import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useConversation, useSendMessage } from '../../hooks/useConversations';
import { useModels } from '../../hooks/useModels';
import { useWallet } from '../../hooks/useWallet';
import { describeSendError, type ChatErrorInfo } from '../../lib/chatErrors';
import { formatCredits } from '../../lib/format';
import { ApiError } from '../../services/apiError';
import { useChatStore } from '../../stores/chatStore';
import type { AiModel } from '../../types/catalog';
import Alert from '../ui/Alert';
import Composer from './Composer';
import MessageBubble from './MessageBubble';
import ModelSelect from './ModelSelect';

/** Modèle à utiliser : le choix de l'utilisateur, sinon celui de la conversation, sinon le premier du catalogue. */
function resolveModel(selected: string | null, conversationModel: string | undefined, catalogue: AiModel[]): string | null {
  for (const candidate of [selected, conversationModel]) {
    if (candidate && catalogue.some((model) => model.id === candidate)) return candidate;
  }

  return catalogue[0]?.id ?? null;
}

type Props = { conversationId?: string };

/** Fil de discussion. Remonté à chaque changement de conversation (clé), donc sans état résiduel. */
export default function ChatThread({ conversationId }: Props) {
  const navigate = useNavigate();
  const location = useLocation();
  const conversation = useConversation(conversationId);
  const models = useModels();
  const wallet = useWallet();
  const send = useSendMessage();
  const selectedModel = useChatStore((state) => state.selectedModel);
  const setSelectedModel = useChatStore((state) => state.setSelectedModel);

  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<ChatErrorInfo | null>(null);
  const [notice, setNotice] = useState<string | null>((location.state as { notice?: string } | null)?.notice ?? null);
  const endRef = useRef<HTMLDivElement>(null);

  const catalogue = models.data?.models ?? [];
  const modelId = resolveModel(selectedModel, conversation.data?.model?.id, catalogue);
  const modelNames = new Map(catalogue.map((model) => [model.id, model.display_name]));
  const messages = conversation.data?.messages ?? [];
  const noModels = !models.isPending && catalogue.length === 0;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, pending]);

  const handleSend = async () => {
    const content = draft.trim();
    if (!content || !modelId || send.isPending) return;

    setError(null);
    setNotice(null);
    setPending(content);
    setDraft('');

    try {
      const result = await send.mutateAsync({ conversationId: conversationId ?? null, content, model: modelId });

      const notices: string[] = [];
      if (result.historyTruncated) {
        notices.push('Pour limiter le coût, seuls les échanges les plus récents sont transmis au modèle.');
      }
      if (!result.persisted) {
        notices.push("Cette réponse n'a pas pu être enregistrée dans l'historique : copiez-la si vous souhaitez la conserver.");
      }
      const message = notices.join(' ') || null;

      setPending(null);
      if (conversationId) {
        setNotice(message);
      } else {
        // Nouvelle conversation : on ouvre sa page ; le fil est remonté, la remarque voyage avec la navigation.
        navigate(`/app/chat/${result.conversation.id}`, { replace: true, state: { notice: message } });
      }
    } catch (failure) {
      // L'échec n'a rien enregistré ni facturé côté serveur : le brouillon revient dans la zone de saisie.
      setPending(null);
      setDraft(content);
      setError(describeSendError(failure));
    }
  };

  if (conversationId && conversation.isPending) {
    return <p className="p-6 text-slate-400">Chargement de la conversation…</p>;
  }

  if (conversationId && conversation.error) {
    const notFound = conversation.error instanceof ApiError && conversation.error.status === 404;

    return (
      <div className="space-y-4 p-6">
        <Alert>{notFound ? "Cette conversation n'existe pas ou n'est pas disponible dans cet espace." : 'Impossible de charger la conversation.'}</Alert>
        <Link to="/app/chat" className="text-amber-300 underline underline-offset-4">
          Démarrer une nouvelle conversation
        </Link>
      </div>
    );
  }

  const title = conversation.data?.title ?? 'Nouvelle conversation';
  const available = wallet.data?.available;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <h1 className="min-w-0 truncate text-lg font-semibold">{title}</h1>
        {available !== undefined ? <p className="text-sm text-slate-400">Crédits disponibles : {formatCredits(available)}</p> : null}
      </header>

      <div role="log" aria-label="Conversation" aria-live="polite" className="min-h-0 flex-1 space-y-4 overflow-y-auto py-4 pr-1">
        {messages.length === 0 && pending === null ? (
          <div className="mx-auto mt-10 max-w-md text-center">
            <p className="text-xl font-semibold">Comment puis-je vous aider ?</p>
            <p className="mt-2 text-sm text-slate-400">
              Choisissez un modèle, écrivez votre message : le prix de chaque réponse est affiché, et rien n'est facturé si le fournisseur ne répond pas.
            </p>
          </div>
        ) : null}

        {messages.map((message, index) => (
          <MessageBubble
            key={message.id ?? `${message.role}-${index}`}
            message={message}
            modelName={message.model ? (modelNames.get(message.model) ?? message.model) : null}
          />
        ))}

        {pending !== null ? (
          <>
            <MessageBubble message={{ id: null, role: 'user', content: pending, model: null, finish_reason: null, credits_charged: null, created_at: '' }} />
            <div className="flex justify-start" role="status">
              <p className="rounded-2xl border border-slate-800 bg-slate-900/70 px-4 py-3 text-sm text-slate-400">Le modèle réfléchit…</p>
            </div>
          </>
        ) : null}
        <div ref={endRef} />
      </div>

      <div className="space-y-3 border-t border-slate-800 pt-3">
        {notice ? (
          <p role="status" className="rounded-lg border border-slate-700 bg-slate-900/60 px-4 py-2 text-xs text-slate-300">
            {notice}
          </p>
        ) : null}
        {error ? (
          <div className="space-y-1">
            <Alert>{error.message}</Alert>
            {error.suggestWallet ? (
              <Link to="/app/wallet" className="text-sm text-amber-300 underline underline-offset-4">
                Voir mon portefeuille
              </Link>
            ) : null}
          </div>
        ) : null}
        {noModels ? <Alert>Aucun modèle n'est disponible pour le moment : le chat est temporairement indisponible.</Alert> : null}

        <Composer
          value={draft}
          onChange={setDraft}
          onSubmit={() => void handleSend()}
          disabled={noModels || modelId === null}
          sending={send.isPending}
        >
          <ModelSelect models={catalogue} value={modelId} onChange={setSelectedModel} disabled={send.isPending} />
        </Composer>
      </div>
    </div>
  );
}
