import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import Logo from './Logo';

type Props = { title: string; subtitle: string; children: ReactNode; footer?: ReactNode };

export default function AuthLayout({ title, subtitle, children, footer }: Props) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 py-12 text-white">
      <Link to="/" aria-label="Lifero AI, accueil" className="mb-8 rounded focus-visible:outline-2 focus-visible:outline-amber-400">
        <Logo size={48} />
      </Link>
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/60 p-8 shadow-xl">
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="mt-2 text-sm text-slate-400">{subtitle}</p>
        <div className="mt-6">{children}</div>
      </div>
      {footer ? <p className="mt-6 text-sm text-slate-400">{footer}</p> : null}
    </main>
  );
}
