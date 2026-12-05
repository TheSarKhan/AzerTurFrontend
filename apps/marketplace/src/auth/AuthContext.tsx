import { isApiError, revokeSession } from '@aztrip/api';
import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, AUTH, setSessionExpiredHandler, tokenStore } from '../lib/api';
import { clearFavorites, syncFavoritesAfterLogin } from '../lib/favorites';
import type { AuthResponse, Me } from '../lib/types';

type Status = 'loading' | 'anonymous' | 'authenticated';
interface AuthState {
  status: Status;
  me: Me | null;
  login: (email: string, password: string) => Promise<void>;
  register: (input: { email: string; password: string; fullName: string; phone?: string }) => Promise<void>;
  logout: () => Promise<void>;
  reload: () => Promise<void>;
}
const Ctx = createContext<AuthState | null>(null);

/** The site is public: a visitor is never blocked while the session is being restored. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [status, setStatus] = useState<Status>(tokenStore.get() ? 'loading' : 'anonymous');
  const [me, setMe] = useState<Me | null>(null);

  const apply = useCallback((r: AuthResponse) => {
    tokenStore.set({ accessToken: r.accessToken, refreshToken: r.refreshToken });
    setMe(r.me);
    setStatus('authenticated');
    void syncFavoritesAfterLogin();
  }, []);
  const clear = useCallback(() => {
    tokenStore.set(null);
    setMe(null);
    setStatus('anonymous');
    clearFavorites();
    qc.removeQueries({ queryKey: ['me'] });
  }, [qc]);

  useEffect(() => {
    setSessionExpiredHandler(clear);
    let cancelled = false;
    (async () => {
      if (!tokenStore.get()) return;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          if (!(await api.refresh())) return cancelled ? undefined : clear();
          const m = await api.get<Me>(`${AUTH}/me`);
          if (!cancelled) {
            setMe(m);
            setStatus('authenticated');
          }
          return;
        } catch (e) {
          if (cancelled) return;
          const transient = !isApiError(e) || e.status === 429 || e.status >= 500;
          if (!transient) return clear();
          if (attempt === 2) return setStatus('anonymous'); // tokens stay, the next load retries
          await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [clear]);

  const value = useMemo<AuthState>(
    () => ({
      status,
      me,
      login: async (email, password) => apply(await api.post<AuthResponse>(`${AUTH}/login`, { email, password })),
      register: async (input) => apply(await api.post<AuthResponse>(`${AUTH}/register`, input)),
      logout: async () => {
        // throws when the server cannot be reached: the session stays and the caller says so
        if (tokenStore.get()) await revokeSession(async () => {
          const t = tokenStore.get();
          if (t) await api.post(`${AUTH}/logout`, { refreshToken: t.refreshToken });
        });
        clear();
      },
      reload: async () => setMe(await api.get<Me>(`${AUTH}/me`)),
    }),
    [status, me, apply, clear],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth must be used inside <AuthProvider>');
  return v;
}
