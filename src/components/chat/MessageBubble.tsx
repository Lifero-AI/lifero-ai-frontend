import { useState } from 'react';
import { formatCredits } from '../../lib/format';
import type { ChatMessage } from '../../types/chat';
import Markdown from './Markdown';

const finishNotes: Record<string, string> = {
  length: 'Réponse interrompue : la limite de longueur a été atteinte.',
  refusal: 'Le modèle a refusé de répondre à cette demande.',
  content_filter: 'La réponse a été filtrée par le fournisseur.',
};

type Props = { message: ChatMessage; modelName?: string | null };

export default function MessageBubble({ message, modelName }: Props) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');

  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-amber-400 px-4 py-3 text-sm text-slate-950">
          <span className="sr-only">Vous : </span>
          {message.content}
        </div>
      </div>
    );
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopyState('copied');
      setTimeout(() => setCopyState('idle'), 2000);
    } catch {
      setCopyState('failed');
    }
  };

  const note = message.finish_reason ? finishNotes[message.finish_reason] : undefined;

  return (
    <div className="flex justify-start">
      <article className="w-full max-w-[92%] rounded-2xl rounded-bl-md border border-slate-800 bg-slate-900/70 px-4 py-3">
        <span className="sr-only">Réponse : </span>
        <Markdown>{message.content}</Markdown>
        {note ? <p className="mt-3 text-xs text-amber-300">{note}</p> : null}
        <footer className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
          {modelName ? <span>{modelName}</span> : null}
          {message.credits_charged !== null ? <span>{formatCredits(message.credits_charged)}</span> : null}
          <button
            type="button"
            onClick={() => void copy()}
            aria-label="Copier la réponse"
            className="rounded px-1 underline-offset-2 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            {copyState === 'copied' ? 'Copié' : copyState === 'failed' ? 'Copie impossible' : 'Copier'}
          </button>
        </footer>
      </article>
    </div>
  );
}
