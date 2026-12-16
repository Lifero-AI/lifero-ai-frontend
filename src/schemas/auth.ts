import { z } from 'zod';

const email = z
  .string()
  .trim()
  .min(1, "L'adresse e-mail est obligatoire.")
  .max(254, "L'adresse e-mail est trop longue.")
  .pipe(z.email("Saisissez une adresse e-mail valide."));

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Le mot de passe est obligatoire.'),
});

/** Même politique que le backend en production (12 caractères, casse, chiffre, symbole). */
export const passwordPolicy = z
  .string()
  .min(12, 'Au moins 12 caractères.')
  .regex(/[a-z]/, 'Au moins une minuscule.')
  .regex(/[A-Z]/, 'Au moins une majuscule.')
  .regex(/[0-9]/, 'Au moins un chiffre.')
  .regex(/[^A-Za-z0-9]/, 'Au moins un symbole.');

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Saisissez votre nom.')
      .max(150, 'Le nom est trop long.'),
    email,
    password: passwordPolicy,
    password_confirmation: z.string().min(1, 'Confirmez le mot de passe.'),
  })
  .refine((values) => values.password === values.password_confirmation, {
    path: ['password_confirmation'],
    message: 'Les mots de passe ne correspondent pas.',
  });

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({
    password: passwordPolicy,
    password_confirmation: z.string().min(1, 'Confirmez le mot de passe.'),
  })
  .refine((values) => values.password === values.password_confirmation, {
    path: ['password_confirmation'],
    message: 'Les mots de passe ne correspondent pas.',
  });

export type LoginForm = z.infer<typeof loginSchema>;
export type RegisterForm = z.infer<typeof registerSchema>;
export type ForgotPasswordForm = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordForm = z.infer<typeof resetPasswordSchema>;
