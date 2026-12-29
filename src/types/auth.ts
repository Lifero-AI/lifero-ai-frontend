/** Compte tel que renvoyé par GET /api/v1/me (champs publics uniquement). */
export type User = {
  id: string;
  name: string;
  email: string;
  email_verified: boolean;
  /** Administrateur de la plateforme (désigné par le serveur) : affiche l'accès à la console. */
  is_platform_admin: boolean;
  preferred_locale: 'fr' | 'en' | null;
};

export type LoginPayload = { email: string; password: string };

export type RegisterPayload = {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
};

export type ResetPasswordPayload = {
  token: string;
  email: string;
  password: string;
  password_confirmation: string;
};

/** Les trois valeurs du lien de vérification reçu par e-mail. */
export type VerifyEmailParams = { id: string; expires: string; signature: string };

/** Enveloppe de succès de l'API : { data: ... } */
export type DataEnvelope<T> = { data: T };
