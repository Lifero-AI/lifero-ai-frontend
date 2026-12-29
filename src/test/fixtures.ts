import type { User } from '../types/auth';
import type { ActiveContext } from '../types/context';

export const romain: User = {
  id: '01a1f35f-c80a-7e04-9313-e25516297516',
  name: 'Romain Akpo',
  email: 'romain@example.com',
  email_verified: true,
  is_platform_admin: false,
  preferred_locale: 'fr',
};

/** Compte qui n'a pas encore confirmé son adresse e-mail. */
/** Administrateur de la plateforme. */
export const adminRomain: User = { ...romain, is_platform_admin: true };

export const unverifiedRomain: User = { ...romain, email_verified: false };

export const personalContext: ActiveContext = { type: 'personal', id: romain.id, label: 'Espace personnel' };
export const acmeContext: ActiveContext = { type: 'organization', id: 'org-acme', label: 'Acme SARL', role: 'admin' };

export const strongPassword = 'Str0ng!Passw0rd';

import type { LedgerTransaction, Wallet } from '../types/wallet';

export const personalWallet: Wallet = {
  id: 'wallet-personal',
  owner: { type: 'personal', id: romain.id },
  unit: 'credit',
  status: 'active',
  balance: 5000,
  reserved: 300,
  available: 4700,
};

export const organizationWallet: Wallet = {
  id: 'wallet-acme',
  owner: { type: 'organization', id: 'org-acme' },
  unit: 'credit',
  status: 'active',
  balance: 120000,
  reserved: 0,
  available: 120000,
};

export function transaction(overrides: Partial<LedgerTransaction> = {}): LedgerTransaction {
  return {
    id: 'tx-1',
    type: 'topup',
    direction: 'credit',
    amount: 5000,
    balance_after: 5000,
    description: 'Recharge',
    reference: { type: 'payment', id: 'p1' },
    created_at: '2026-11-20T08:30:00Z',
    ...overrides,
  };
}
