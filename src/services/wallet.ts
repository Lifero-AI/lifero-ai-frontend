import type { DataEnvelope } from '../types/auth';
import type { LedgerTransaction, TransactionPage, Wallet } from '../types/wallet';
import { api } from './api';

export async function fetchWallet(): Promise<Wallet> {
  const { data } = await api.get<DataEnvelope<Wallet>>('/wallet');
  return data.data;
}

type TransactionsResponse = DataEnvelope<LedgerTransaction[]> & { meta: { next_cursor: string | null } };

/** Historique, de la plus récente à la plus ancienne (pagination par curseur). */
export async function fetchTransactions(cursor: string | null = null, limit = 25): Promise<TransactionPage> {
  const { data } = await api.get<TransactionsResponse>('/wallet/transactions', {
    params: { limit, ...(cursor ? { cursor } : {}) },
  });

  return { transactions: data.data, nextCursor: data.meta.next_cursor };
}
