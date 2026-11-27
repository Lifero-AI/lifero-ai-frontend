import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ChatThread from '../components/chat/ChatThread';
import ConversationList from '../components/chat/ConversationList';
import { useContextStore } from '../stores/contextStore';

export default function ChatPage() {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const contextId = useContextStore((state) => state.activeContext?.id);
  const previousContext = useRef(contextId);
  const [listOpen, setListOpen] = useState(false);

  // Une conversation appartient à un espace : si l'utilisateur en change, on repart d'une page neuve.
  useEffect(() => {
    if (previousContext.current && contextId && previousContext.current !== contextId) {
      navigate('/app/chat', { replace: true });
    }
    previousContext.current = contextId;
  }, [contextId, navigate]);

  return (
    <main className="mx-auto flex h-[calc(100dvh-5.5rem)] max-w-7xl gap-4 px-4 py-4">
      <aside className={`${listOpen ? 'flex' : 'hidden'} w-full shrink-0 flex-col md:flex md:w-72`}>
        <ConversationList currentId={conversationId} onNavigate={() => setListOpen(false)} />
      </aside>

      <section className={`${listOpen ? 'hidden' : 'flex'} min-w-0 flex-1 flex-col md:flex`}>
        <button
          type="button"
          onClick={() => setListOpen(true)}
          className="mb-2 self-start rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 md:hidden"
        >
          Conversations
        </button>
        {/* La clé remonte le fil à chaque conversation : aucun brouillon ni erreur ne fuit d'une conversation à l'autre. */}
        <ChatThread key={conversationId ?? 'new'} conversationId={conversationId} />
      </section>
    </main>
  );
}
