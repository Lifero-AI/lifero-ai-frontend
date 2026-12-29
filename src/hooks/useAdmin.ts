import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  confirmMfa,
  disablePaymentMethod,
  enablePaymentMethod,
  enrollMfa,
  getExchangeRate,
  getMfaStatus,
  getOverview,
  listAdminModels,
  listAdminPaymentMethods,
  listAuditLogs,
  lockMfa,
  publishExchangeRate,
  setModelStatus,
  syncCatalog,
  syncPaymentMethods,
  verifyMfa,
} from '../services/admin';

const MFA_KEY = ['admin', 'mfa'] as const;

export function useMfaStatus(enabled: boolean) {
  return useQuery({ queryKey: MFA_KEY, queryFn: getMfaStatus, enabled, retry: false, staleTime: 10_000 });
}

export function useEnrollMfa() {
  return useMutation({ mutationFn: enrollMfa });
}

export function useConfirmMfa() {
  return useMutation({ mutationFn: (code: string) => confirmMfa(code) });
}

export function useVerifyMfa() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { code: string } | { recovery_code: string }) => verifyMfa(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: MFA_KEY }),
  });
}

export function useLockMfa() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: lockMfa,
    // La console se referme : les données déjà chargées ne doivent pas rester à l'écran.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin'] }),
  });
}

export const useOverview = () => useQuery({ queryKey: ['admin', 'overview'], queryFn: getOverview, retry: false });
export const useAdminExchangeRate = () => useQuery({ queryKey: ['admin', 'exchange-rate'], queryFn: getExchangeRate, retry: false });
export const useAdminModels = () => useQuery({ queryKey: ['admin', 'models'], queryFn: listAdminModels, retry: false });
export const useAdminPaymentMethods = () => useQuery({ queryKey: ['admin', 'payment-methods'], queryFn: listAdminPaymentMethods, retry: false });

export function useAuditLogs(action: string) {
  return useInfiniteQuery({
    queryKey: ['admin', 'audit', action],
    queryFn: ({ pageParam }) => listAuditLogs({ action: action || undefined, cursor: pageParam }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    retry: false,
  });
}

/** Après une modification : la vue d'ensemble, la liste concernée et le journal sont à relire. */
function useRefreshAfter(...keys: string[]) {
  const queryClient = useQueryClient();

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin', 'overview'] }),
      queryClient.invalidateQueries({ queryKey: ['admin', 'audit'] }),
      ...keys.map((key) => queryClient.invalidateQueries({ queryKey: ['admin', key] })),
    ]);
}

export function usePublishExchangeRate() {
  const refresh = useRefreshAfter('exchange-rate');
  return useMutation({ mutationFn: publishExchangeRate, onSuccess: refresh });
}

export function useSyncCatalog() {
  const refresh = useRefreshAfter('models');
  return useMutation({ mutationFn: (reason: string) => syncCatalog(reason), onSuccess: refresh });
}

export function useSetModelStatus() {
  const refresh = useRefreshAfter('models');
  return useMutation({
    mutationFn: (v: { slug: string; status: 'active' | 'disabled'; reason: string }) => setModelStatus(v.slug, v.status, v.reason),
    onSuccess: refresh,
  });
}

export function useSyncPaymentMethods() {
  const refresh = useRefreshAfter('payment-methods');
  return useMutation({ mutationFn: (reason: string) => syncPaymentMethods(reason), onSuccess: refresh });
}

export function useEnablePaymentMethod() {
  const refresh = useRefreshAfter('payment-methods');
  return useMutation({
    mutationFn: (v: { id: string; provider: string; min_amount: number; max_amount: number; reason: string }) => {
      const { id, ...input } = v;
      return enablePaymentMethod(id, input);
    },
    onSuccess: refresh,
  });
}

export function useDisablePaymentMethod() {
  const refresh = useRefreshAfter('payment-methods');
  return useMutation({ mutationFn: (v: { id: string; reason: string }) => disablePaymentMethod(v.id, v.reason), onSuccess: refresh });
}
