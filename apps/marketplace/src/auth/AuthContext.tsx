import { isApiError, revokeSession } from '@aztrip/api';
import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, AUTH, BUSINESS_URL, setSessionExpiredHandler, tokenStore } from '../lib/api';
import { clearFavorites, syncFavoritesAfterLogin } from '../lib/favorites';
import type { AuthResponse, Me } from '../lib/types';

type Status = 'loading' | 'anonymous' | 'authenticated';
type SignIn = { session: AuthResponse | null; handoff: string | null };
interface AuthState {
  status: Status;
  me: Me | null;
  login: (email: string, password: string) => Promise<void>;
  /** The sign-in window. Resolves true for a company account, when the browser is leaving for the company panel. */
  signIn: (email: string, password: string, mfaCode?: string) => Promise<boolean>;
  register: (input: { email: string; password: string }) => Promise<void>;
  /** Resolves true for a company account, when the browser is leaving for the company panel. */
  loginWithGoogle: (credential: string) => Promise<boolean>;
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
  /** One address is one account: it is either a customer's session here or a way into the company panel. */
  const enter = useCallback((r: SignIn) => {
    if (r.session) {
      apply(r.session);
      return false;
    }
    // the code works once and goes in the fragment, which is never sent to a server or written to its logs
    window.location.assign(`${BUSINESS_URL}/auth/handoff#code=${encodeURIComponent(r.handoff ?? '')}`);
    return true;
  }, [apply]);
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
      signIn: async (email, password, mfaCode) => enter(await api.post<SignIn>(`${AUTH}/login/any`, { email, password, mfaCode })),
      // nobody is signed in by it: the account opens once the address is confirmed
      register: async (input) => {
        await api.post(`${AUTH}/register`, input);
      },
      loginWithGoogle: async (credential) => enter(await api.post<SignIn>(`${AUTH}/google`, { credential })),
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
    [status, me, apply, enter, clear],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth must be used inside <AuthProvider>');
  return v;
}
