import { useState } from 'react';
import { useCurrentUser, useResendVerification } from '../hooks/useAuth';
import { toApiError } from '../services/apiError';
import { describeError } from '../lib/formErrors';
import Button from './ui/Button';

/**
 * Bandeau affiché tant que l'adresse e-mail n'est pas confirmée. L'usage reste possible, mais recharger le
 * portefeuille exige une adresse vérifiée : l'utilisateur doit pouvoir redemander le lien sans chercher.
 */
export default function EmailVerificationBanner() {
  const { data: user } = useCurrentUser();
  const resend = useResendVerification();
  const [notice, setNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  if (!user || user.email_verified) return null;

  const send = async () => {
    setNotice(null);
    try {
      const status = await resend.mutateAsync();
      if (status === 'verification_sent') {
        setNotice({ tone: 'ok', text: `E-mail envoyé à ${user.email}. Pensez à vérifier vos courriers indésirables.` });
      }
    } catch (error) {
      const apiError = toApiError(error);
      setNotice({
        tone: 'error',
        text: apiError.status === 429 ? 'Vous avez déjà demandé plusieurs e-mails : patientez quelques minutes avant d\'en redemander un.' : describeError(apiError),
      });
    }
  };

  return (
    <section aria-label="Adresse e-mail à confirmer" className="border-b border-amber-400/30 bg-amber-400/10">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-3 text-sm">
        <p className="text-amber-100">
          Confirmez votre adresse e-mail <strong>{user.email}</strong> pour pouvoir recharger votre portefeuille.
        </p>
        <div className="flex items-center gap-3">
          {notice ? (
            <p role={notice.tone === 'error' ? 'alert' : 'status'} className={notice.tone === 'error' ? 'text-red-300' : 'text-emerald-300'}>
              {notice.text}
            </p>
          ) : null}
          <Button variant="ghost" onClick={() => void send()} loading={resend.isPending}>
            Renvoyer l&apos;e-mail
          </Button>
        </div>
      </div>
    </section>
  );
}
