import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import Button from '../ui/Button';

type Props = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  disabled: boolean;
  sending: boolean;
  /** Emplacement du sélecteur de modèle. */
  children?: ReactNode;
};

export default function Composer({ value, onChange, onSubmit, disabled, sending, children }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const canSend = !disabled && !sending && value.trim() !== '';

  // La zone de saisie grandit avec le texte, jusqu'à une hauteur raisonnable.
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    element.style.height = 'auto';
    element.style.height = `${Math.min(element.scrollHeight, 200)}px`;
  }, [value]);

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Entrée envoie, Maj+Entrée saute une ligne ; on ne coupe jamais une saisie en cours de composition (clavier mobile, IME).
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      if (canSend) onSubmit();
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (canSend) onSubmit();
      }}
      className="space-y-3"
    >
      <div className="flex items-end gap-3">
        <textarea
          ref={ref}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={onKeyDown}
          disabled={disabled}
          rows={1}
          maxLength={200_000}
          placeholder="Écrivez votre message…"
          aria-label="Votre message"
          className="max-h-[200px] min-h-[44px] flex-1 resize-none rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-2 focus:outline-amber-400 disabled:opacity-60"
        />
        <Button type="submit" loading={sending} disabled={!canSend && !sending}>
          {sending ? 'Envoi…' : 'Envoyer'}
        </Button>
      </div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        {children}
        <p className="text-xs text-slate-500">Entrée pour envoyer · Maj+Entrée pour une nouvelle ligne</p>
      </div>
    </form>
  );
}
