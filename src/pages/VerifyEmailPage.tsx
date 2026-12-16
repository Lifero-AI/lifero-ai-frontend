import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import { useCurrentUser, useResendVerification, useVerifyEmail } from '../hooks/useAuth';
import { describeError } from '../lib/formErrors';
import { toApiError } from '../services/apiError';

/** Page où mène le lien reçu par e-mail : elle appelle l'API une seule fois avec les trois valeurs du lien. */
export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const id = params.get('id');
  const expires = params.get('expires');
  const signature = params.get('signature');
  const complete = Boolean(id && expires && signature);

  const { data: user } = useCurrentUser();
  const verify = useVerifyEmail();
  const resend = useResendVerification();
  const started = useRef(false);
  const [resent, setResent] = useState(false);

  useEffect(() => {
    if (started.current || !id || !expires || !signature) return;
    started.current = true;
    verify.mutate({ id, expires, signature });
  }, [id, expires, signature, verify]);

  if (verify.isSuccess) {
    return (
      <AuthLayout title="Adresse confirmée" subtitle="Merci, votre adresse e-mail est vérifiée.">
        <div className="space-y-4" role="status">
          <p className="text-slate-200">Vous pouvez maintenant recharger votre portefeuille.</p>
          <Link
            to={user ? '/app' : '/login'}
            className="inline-block rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-300"
          >
            {user ? 'Continuer' : 'Se connecter'}
          </Link>
        </div>
      </AuthLayout>
    );
  }

  if (!complete || verify.isError) {
    const error = verify.error ? toApiError(verify.error) : null;
    const isLinkProblem = !complete || error?.code === 'invalid_verification_link';

    return (
      <AuthLayout title={isLinkProblem ? 'Lien invalide ou expiré' : 'Vérification impossible'} subtitle="Votre adresse n'a pas pu être confirmée.">
        <div className="space-y-4">
          <Alert>
            {isLinkProblem
              ? 'Ce lien de vérification est invalide ou a expiré (24 heures).'
              : describeError(error ?? toApiError(new Error('Erreur inconnue')))}
          </Alert>

          {user ? (
            <div className="space-y-2">
              <Button
                variant="ghost"
                loading={resend.isPending}
                onClick={async () => {
                  await resend.mutateAsync().catch(() => undefined);
                  setResent(true);
                }}
              >
                Renvoyer l&apos;e-mail de vérification
              </Button>
              {resent && !resend.isError ? <p role="status" className="text-sm text-emerald-300">Un nouvel e-mail a été envoyé.</p> : null}
              {resend.isError ? <p role="alert" className="text-sm text-red-300">{describeError(toApiError(resend.error))}</p> : null}
            </div>
          ) : (
            <p className="text-sm text-slate-400">
              Connectez-vous pour demander un nouveau lien de vérification.{' '}
              <Link to="/login" className="font-medium text-amber-400 underline underline-offset-4">
                Se connecter
              </Link>
            </p>
          )}
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Vérification en cours…" subtitle="Nous confirmons votre adresse e-mail.">
      <p role="status" className="text-slate-300">Un instant…</p>
    </AuthLayout>
  );
}
