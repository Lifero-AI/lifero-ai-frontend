import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchMe, login, logout, register } from '../services/auth';
import { useContextStore } from '../stores/contextStore';
import type { LoginPayload, RegisterPayload, User } from '../types/auth';

export const meQueryKey = ['me'] as const;

/** Compte connecté : `data` vaut null quand personne n'est connecté. */
export function useCurrentUser() {
  return useQuery({
    queryKey: meQueryKey,
    queryFn: fetchMe,
    staleTime: 5 * 60_000,
    retry: false,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: LoginPayload) => login(payload),
    onSuccess: (user: User) => queryClient.setQueryData(meQueryKey, user),
  });
}

export function useRegister() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: RegisterPayload) => register(payload),
    onSuccess: (user: User) => queryClient.setQueryData(meQueryKey, user),
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const setActiveContext = useContextStore((state) => state.setActiveContext);

  return useMutation({
    mutationFn: () => logout(),
    onSuccess: () => {
      // Aucune donnée de la session précédente ne doit rester en mémoire.
      setActiveContext(null);
      queryClient.removeQueries();
      queryClient.setQueryData(meQueryKey, null);
    },
  });
}
