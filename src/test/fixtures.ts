import type { User } from '../types/auth';
import type { ActiveContext } from '../types/context';

export const romain: User = {
  id: '01a1f35f-c80a-7e04-9313-e25516297516',
  name: 'Romain Akpo',
  email: 'romain@example.com',
  email_verified: false,
  preferred_locale: 'fr',
};

export const personalContext: ActiveContext = { type: 'personal', id: romain.id, label: 'Espace personnel' };
export const acmeContext: ActiveContext = { type: 'organization', id: 'org-acme', label: 'Acme SARL', role: 'admin' };

export const strongPassword = 'Str0ng!Passw0rd';
