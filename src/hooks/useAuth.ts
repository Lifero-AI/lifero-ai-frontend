import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchMe, forgotPassword, login, logout, register, resendVerification, resetPassword, verifyEmail } from '../services/auth';
import { useContextStore } from '../stores/contextStore';
import type { LoginPayload, RegisterPayload, ResetPasswordPayload, User, VerifyEmailParams } from '../types/auth';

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

/** Inscription : ne connecte personne (le compte doit d'abord confirmer son adresse e-mail). */
export function useRegister() {
  return useMutation({ mutationFn: (payload: RegisterPayload) => register(payload) });
}

export function useForgotPassword() {
  return useMutation({ mutationFn: (email: string) => forgotPassword(email) });
}

export function useResetPassword() {
  return useMutation({ mutationFn: (payload: ResetPasswordPayload) => resetPassword(payload) });
}

export function useVerifyEmail() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: VerifyEmailParams) => verifyEmail(params),
    // Si l'utilisateur est connecté, son profil (et le bandeau d'avertissement) doit se mettre à jour.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: meQueryKey }),
  });
}

export function useResendVerification() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => resendVerification(),
    onSuccess: (status) => {
      if (status === 'already_verified') void queryClient.invalidateQueries({ queryKey: meQueryKey });
    },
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
