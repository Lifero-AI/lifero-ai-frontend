import type { ButtonHTMLAttributes } from 'react';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'ghost';
  loading?: boolean;
};

const styles = {
  primary:
    'bg-amber-400 text-slate-950 hover:bg-amber-300 focus-visible:outline-amber-300 disabled:bg-amber-400/50',
  ghost:
    'border border-slate-700 text-slate-200 hover:bg-slate-800 focus-visible:outline-slate-400 disabled:text-slate-500',
} as const;

export default function Button({ variant = 'primary', loading = false, disabled, children, className = '', ...rest }: Props) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed ${styles[variant]} ${className}`}
    >
      {children}
    </button>
  );
}
