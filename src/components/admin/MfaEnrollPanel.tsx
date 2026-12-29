import { useQueryClient } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import { useState } from 'react';
import { useConfirmMfa, useEnrollMfa } from '../../hooks/useAdmin';
import { describeAdminError } from '../../lib/adminErrors';
import { toApiError } from '../../services/apiError';
import type { MfaEnrollment } from '../../types/admin';
import Alert from '../ui/Alert';
import Button from '../ui/Button';

/**
 * Activation de la double authentification : obligatoire pour tout administrateur (ADR-0014).
 * Trois temps : clé et code QR, premier code pour confirmer, puis codes de secours affichés UNE SEULE FOIS.
 */
export default function MfaEnrollPanel() {
  const queryClient = useQueryClient();
  const enroll = useEnrollMfa();
  const confirm = useConfirmMfa();
  const [enrollment, setEnrollment] = useState<MfaEnrollment | null>(null);
  const [code, setCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = async () => {
    setError(null);
    try {
      setEnrollment(await enroll.mutateAsync());
    } catch (failure) {
      setError(describeAdminError(toApiError(failure)));
    }
  };

  const submit = async () => {
    setError(null);
    try {
      setRecoveryCodes(await confirm.mutateAsync(code));
    } catch (failure) {
      setError(describeAdminError(toApiError(failure)));
    }
  };

  const downloadCodes = () => {
    if (!recoveryCodes) return;
    const url = URL.createObjectURL(new Blob([`Codes de secours Lifero AI\n\n${recoveryCodes.join('\n')}\n`], { type: 'text/plain' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'lifero-ai-codes-de-secours.txt';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="mx-auto max-w-xl rounded-2xl border border-slate-800 bg-slate-900/60 p-6" aria-labelledby="mfa-enroll-title">
      <h1 id="mfa-enroll-title" className="text-2xl font-semibold">
        Activer la double authentification
      </h1>
      <p className="mt-2 text-sm text-slate-400">
        La console d&apos;administration exige un code à usage unique en plus de votre mot de passe : elle règle les prix et agit sur l&apos;argent de la plateforme.
      </p>

      {error ? (
        <div className="mt-4">
          <Alert>{error}</Alert>
        </div>
      ) : null}

      {recoveryCodes ? (
        <div className="mt-6 space-y-4">
          <p className="text-sm text-slate-200">
            Double authentification activée. Voici vos <strong>codes de secours</strong> : chacun ne sert qu&apos;une fois, si vous perdez votre téléphone. Ils ne seront
            <strong> plus jamais affichés</strong>.
          </p>
          <ul aria-label="Codes de secours" className="grid grid-cols-2 gap-2 rounded-lg border border-slate-700 bg-slate-950 p-4 font-mono text-sm">
            {recoveryCodes.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-3">
            <Button variant="ghost" onClick={() => void navigator.clipboard.writeText(recoveryCodes.join('\n'))}>
              Copier
            </Button>
            <Button variant="ghost" onClick={downloadCodes}>
              Télécharger
            </Button>
          </div>
          <label className="flex items-start gap-2 text-sm text-slate-200">
            <input type="checkbox" checked={saved} onChange={(event) => setSaved(event.target.checked)} className="mt-1" />
            J&apos;ai conservé ces codes en lieu sûr.
          </label>
          <Button disabled={!saved} onClick={() => void queryClient.invalidateQueries({ queryKey: ['admin', 'mfa'] })}>
            Continuer vers la console
          </Button>
        </div>
      ) : enrollment ? (
        <form
          className="mt-6 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <p className="text-sm text-slate-200">
            1. Dans votre application d&apos;authentification (Google Authenticator, Microsoft Authenticator, Aegis, 1Password…), scannez ce code, ou saisissez la clé.
          </p>
          <div className="inline-block rounded-lg bg-white p-3">
            <QRCodeSVG value={enrollment.otpauth_uri} size={168} title="Code QR de double authentification" />
          </div>
          <p className="break-all text-sm text-slate-300">
            Clé : <span className="font-mono text-white">{enrollment.secret}</span>
          </p>
          <div>
            <label htmlFor="mfa-confirm-code" className="text-sm text-slate-200">
              2. Saisissez le code à 6 chiffres affiché par l&apos;application
            </label>
            <input
              id="mfa-confirm-code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={8}
              className="mt-1 w-full max-w-xs rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 font-mono text-lg tracking-widest text-white focus:outline-2 focus:outline-amber-400"
            />
          </div>
          <Button type="submit" loading={confirm.isPending} disabled={code.replace(/\s/g, '').length < 6}>
            Confirmer l&apos;activation
          </Button>
        </form>
      ) : (
        <div className="mt-6">
          <Button onClick={() => void start()} loading={enroll.isPending}>
            Commencer
          </Button>
        </div>
      )}
    </section>
  );
}
