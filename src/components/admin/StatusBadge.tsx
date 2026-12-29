const tones = {
  good: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200',
  warn: 'border-amber-400/40 bg-amber-400/10 text-amber-100',
  bad: 'border-red-500/40 bg-red-500/10 text-red-200',
  neutral: 'border-slate-700 bg-slate-800/60 text-slate-300',
} as const;

export default function StatusBadge({ tone, children }: { tone: keyof typeof tones; children: string }) {
  return <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}
