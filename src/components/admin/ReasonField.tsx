import { useId } from 'react';

type Props = { value: string; onChange: (value: string) => void; label?: string };

/** Le motif est obligatoire pour toute modification : il est enregistré dans le journal d'audit, qui ne peut pas être modifié. */
export default function ReasonField({ value, onChange, label = 'Motif' }: Props) {
  const id = useId();

  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium text-slate-200">
        {label} <span className="font-normal text-slate-500">(obligatoire, enregistré dans le journal)</span>
      </label>
      <textarea
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={2}
        maxLength={500}
        className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:outline-2 focus:outline-amber-400"
      />
    </div>
  );
}
