import { useState } from 'react';
import { useVerifyMfa } from '../../hooks/useAdmin';
import { describeAdminError } from '../../lib/adminErrors';
import { toApiError } from '../../services/apiError';
import Alert from '../ui/Alert';
import Button from '../ui/Button';

/** Vérification (valable 30 minutes) : code de l'application, ou code de secours en cas de perte du téléphone. */
export default function MfaVerifyPanel() {
  const verify = useVerifyMfa();
  const [useRecovery, setUseRecovery] = useState(false);
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    try {
      await verify.mutateAsync(useRecovery ? { recovery_code: value.trim() } : { code: value.replace(/\s/g, '') });
      setValue('');
    } catch (failure) {
      setError(describeAdminError(toApiError(failure)));
    }
  };

  return (
    <section className="mx-auto max-w-md rounded-2xl border border-slate-800 bg-slate-900/60 p-6" aria-labelledby="mfa-verify-title">
      <h1 id="mfa-verify-title" className="text-2xl font-semibold">
        Vérification requise
      </h1>
      <p className="mt-2 text-sm text-slate-400">Confirmez votre identité pour ouvrir la console d&apos;administration (30 minutes).</p>

      {error ? (
        <div className="mt-4">
          <Alert>{error}</Alert>
        </div>
      ) : null}

      <form
        className="mt-6 space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <div>
          <label htmlFor="mfa-code" className="text-sm text-slate-200">
            {useRecovery ? 'Code de secours' : 'Code à 6 chiffres'}
          </label>
          <input
            id="mfa-code"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            inputMode={useRecovery ? 'text' : 'numeric'}
            autoComplete="one-time-code"
            autoFocus
            maxLength={useRecovery ? 32 : 8}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 font-mono text-lg tracking-widest text-white focus:outline-2 focus:outline-amber-400"
          />
        </div>
        <Button type="submit" loading={verify.isPending} disabled={value.trim().length < 6} className="w-full">
          Vérifier
        </Button>
      </form>

      <button
        type="button"
        onClick={() => {
          setUseRecovery((current) => !current);
          setValue('');
          setError(null);
        }}
        className="mt-4 text-sm text-slate-400 underline underline-offset-4 hover:text-white"
      >
        {useRecovery ? "Utiliser le code de mon application" : "J'ai perdu mon téléphone : utiliser un code de secours"}
      </button>
    </section>
  );
}
