import { type AuthTokens, type LoginResponse, type MeDto } from '@edtech/shared';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/** Session only (tokens + signed-in user). Server data lives in TanStack Query. */
interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: MeDto | null;
  setSession: (session: LoginResponse) => void;
  setTokens: (tokens: Pick<AuthTokens, 'accessToken' | 'refreshToken'>) => void;
  clearSession: () => void;
}

export const AUTH_STORAGE_KEY = 'edtech.auth';

const empty = { accessToken: null, refreshToken: null, user: null } as const;

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      ...empty,
      setSession: ({ accessToken, refreshToken, user }) => set({ accessToken, refreshToken, user }),
      setTokens: ({ accessToken, refreshToken }) => set({ accessToken, refreshToken }),
      clearSession: () => set(empty),
    }),
    {
      name: AUTH_STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ accessToken, refreshToken, user }) => ({ accessToken, refreshToken, user }),
    },
  ),
);

/** Signed-in user or `null` (guest). */
export function useCurrentUser(): MeDto | null {
  return useAuthStore((s) => (s.accessToken ? s.user : null));
}
