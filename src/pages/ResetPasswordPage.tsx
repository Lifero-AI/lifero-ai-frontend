import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import TextField from '../components/ui/TextField';
import { useResetPassword } from '../hooks/useAuth';
import { applyServerErrors } from '../lib/formErrors';
import { toApiError } from '../services/apiError';
import { resetPasswordSchema, type ResetPasswordForm } from '../schemas/auth';

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const email = params.get('email');
  const reset = useResetPassword();
  const [formError, setFormError] = useState<string | null>(null);
  const [linkInvalid, setLinkInvalid] = useState(false);
  const [done, setDone] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordForm>({ resolver: zodResolver(resetPasswordSchema), defaultValues: { password: '', password_confirmation: '' } });

  const onSubmit = handleSubmit(async (values) => {
    if (!token || !email) return;

    setFormError(null);
    try {
      await reset.mutateAsync({ token, email, ...values });
      setDone(true);
    } catch (error) {
      if (toApiError(error).code === 'invalid_reset_token') {
        setLinkInvalid(true);
        return;
      }
      setFormError(applyServerErrors(error, setError, ['password']));
    }
  });

  const expired = (
    <AuthLayout title="Lien invalide ou expiré" subtitle="Ce lien ne peut plus être utilisé.">
      <div className="space-y-4">
        <Alert>Le lien de réinitialisation est invalide, a expiré (60 minutes) ou a déjà servi.</Alert>
        <Link to="/forgot-password" className="inline-block font-medium text-amber-400 underline underline-offset-4">
          Demander un nouveau lien
        </Link>
      </div>
    </AuthLayout>
  );

  if (!token || !email || linkInvalid) return expired;

  if (done) {
    return (
      <AuthLayout title="Mot de passe modifié" subtitle="Votre compte est de nouveau accessible.">
        <div className="space-y-4" role="status">
          <p className="text-slate-200">Pour votre sécurité, toutes vos sessions ouvertes ont été fermées. Connectez-vous avec votre nouveau mot de passe.</p>
          <Link to="/login" className="inline-block rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-300">
            Se connecter
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Nouveau mot de passe" subtitle={`Choisissez un nouveau mot de passe pour ${email}.`}>
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {formError ? <Alert>{formError}</Alert> : null}
        <TextField
          label="Nouveau mot de passe"
          type="password"
          autoComplete="new-password"
          hint="12 caractères minimum, avec majuscule, minuscule, chiffre et symbole."
          error={errors.password?.message}
          {...register('password')}
        />
        <TextField
          label="Confirmer le mot de passe"
          type="password"
          autoComplete="new-password"
          error={errors.password_confirmation?.message}
          {...register('password_confirmation')}
        />
        <Button type="submit" loading={isSubmitting} className="w-full">
          {isSubmitting ? 'Enregistrement…' : 'Changer mon mot de passe'}
        </Button>
      </form>
    </AuthLayout>
  );
}
