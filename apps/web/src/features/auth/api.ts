import {
  API_ROUTES,
  type LoginRequest,
  type LoginResponse,
  type LogoutRequest,
  type MeDto,
} from '@edtech/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';
import { useAuthStore } from '@/stores/auth-store';

export function useLogin() {
  const queryClient = useQueryClient();
  const setSession = useAuthStore((s) => s.setSession);
  return useMutation({
    mutationFn: (body: LoginRequest) =>
      apiClient.post<LoginResponse>(API_ROUTES.auth.login, body, { auth: false }),
    onSuccess: (session) => {
      // Never show cached data of a previous user.
      queryClient.clear();
      setSession(session);
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      if (!useAuthStore.getState().refreshToken) return;
      // Read the token per attempt: if the access token expired, the client refreshes (rotating
      // the refresh token) and retries, and the retry must revoke the new token, not the old one.
      const body = (): LogoutRequest => ({
        refreshToken: useAuthStore.getState().refreshToken ?? '',
      });
      await apiClient.post<void>(API_ROUTES.auth.logout, body);
    },
    onSettled: () => {
      // The local session ends even if the api call failed (e.g. token already expired).
      useAuthStore.getState().clearSession();
      queryClient.clear();
    },
  });
}

/** `GET /auth/me`: validates the persisted session on start (401 -> refresh -> login). */
export function useMe() {
  const hasSession = useAuthStore((s) => s.accessToken !== null);
  return useQuery({
    queryKey: queryKeys.me(),
    queryFn: ({ signal }) => apiClient.get<MeDto>(API_ROUTES.auth.me, { signal }),
    enabled: hasSession,
    staleTime: Infinity,
  });
}
