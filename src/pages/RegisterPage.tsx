import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import TextField from '../components/ui/TextField';
import { useRegister } from '../hooks/useAuth';
import { applyServerErrors } from '../lib/formErrors';
import { registerSchema, type RegisterForm } from '../schemas/auth';

export default function RegisterPage() {
  const registerUser = useRegister();
  const [formError, setFormError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', password_confirmation: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await registerUser.mutateAsync(values);
      setSentTo(values.email.trim());
    } catch (error) {
      setFormError(applyServerErrors(error, setError, ['name', 'email', 'password']));
    }
  });

  // Réponse neutre : on ne dit jamais si le compte existait déjà ; on invite à consulter sa boîte mail.
  if (sentTo !== null) {
    return (
      <AuthLayout title="Vérifiez votre boîte mail" subtitle="Dernière étape avant de commencer.">
        <div className="space-y-4" role="status">
          <p className="text-slate-200">
            Si cette adresse peut être utilisée, un e-mail de confirmation vient d&apos;être envoyé à <strong>{sentTo}</strong>.
          </p>
          <p className="text-sm text-slate-400">
            Cliquez sur le lien qu&apos;il contient (valable 24 heures), puis connectez-vous. Pensez à vérifier vos courriers indésirables.
          </p>
          <Link to="/login" className="inline-block font-medium text-amber-400 underline underline-offset-4">
            Aller à la connexion
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Créer un compte"
      subtitle="Un compte unique pour tous vos modèles d'IA."
      footer={
        <>
          Vous avez déjà un compte ?{' '}
          <Link to="/login" className="font-medium text-amber-400 underline underline-offset-4">
            Se connecter
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {formError ? <Alert>{formError}</Alert> : null}
        <TextField label="Nom complet" autoComplete="name" error={errors.name?.message} {...register('name')} />
        <TextField
          label="Adresse e-mail"
          type="email"
          autoComplete="email"
          inputMode="email"
          error={errors.email?.message}
          {...register('email')}
        />
        <TextField
          label="Mot de passe"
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
          {isSubmitting ? 'Création…' : 'Créer mon compte'}
        </Button>
      </form>
    </AuthLayout>
  );
}
