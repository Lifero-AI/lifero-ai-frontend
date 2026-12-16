import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import TextField from '../components/ui/TextField';
import { useForgotPassword } from '../hooks/useAuth';
import { applyServerErrors } from '../lib/formErrors';
import { forgotPasswordSchema, type ForgotPasswordForm } from '../schemas/auth';

export default function ForgotPasswordPage() {
  const forgot = useForgotPassword();
  const [formError, setFormError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordForm>({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: '' } });

  const onSubmit = handleSubmit(async ({ email }) => {
    setFormError(null);
    try {
      await forgot.mutateAsync(email);
      setSentTo(email.trim());
    } catch (error) {
      setFormError(applyServerErrors(error, setError, ['email']));
    }
  });

  // Réponse neutre : identique que le compte existe ou non.
  if (sentTo !== null) {
    return (
      <AuthLayout title="Consultez votre boîte mail" subtitle="Réinitialisation du mot de passe.">
        <div className="space-y-4" role="status">
          <p className="text-slate-200">
            Si un compte existe pour <strong>{sentTo}</strong>, un lien de réinitialisation vient de lui être envoyé.
          </p>
          <p className="text-sm text-slate-400">Le lien est valable 60 minutes et ne peut servir qu&apos;une fois. Pensez à vérifier vos courriers indésirables.</p>
          <Link to="/login" className="inline-block font-medium text-amber-400 underline underline-offset-4">
            Retour à la connexion
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Mot de passe oublié"
      subtitle="Saisissez votre adresse e-mail : nous vous enverrons un lien pour en choisir un nouveau."
      footer={
        <Link to="/login" className="font-medium text-amber-400 underline underline-offset-4">
          Retour à la connexion
        </Link>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {formError ? <Alert>{formError}</Alert> : null}
        <TextField label="Adresse e-mail" type="email" autoComplete="email" inputMode="email" error={errors.email?.message} {...register('email')} />
        <Button type="submit" loading={isSubmitting} className="w-full">
          {isSubmitting ? 'Envoi…' : 'Envoyer le lien'}
        </Button>
      </form>
    </AuthLayout>
  );
}
