/** Portefeuille tel que renvoyé par GET /api/v1/wallet. Montants : entiers de crédits. */
export type Wallet = {
  /** null tant que le portefeuille n'a jamais été crédité. */
  id: string | null;
  owner: { type: 'personal' | 'organization'; id: string };
  unit: 'credit';
  status: 'active' | 'frozen' | 'closed';
  balance: number;
  reserved: number;
  available: number;
};

export type TransactionType = 'topup' | 'bonus' | 'consumption' | 'refund' | 'adjustment' | 'reversal';

export type LedgerTransaction = {
  id: string;
  type: TransactionType;
  direction: 'credit' | 'debit';
  amount: number;
  balance_after: number;
  description: string | null;
  reference: { type: string; id: string | null } | null;
  /** ISO 8601 UTC */
  created_at: string;
};

export type TransactionPage = {
  transactions: LedgerTransaction[];
  nextCursor: string | null;
};
