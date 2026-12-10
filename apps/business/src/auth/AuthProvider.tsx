import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AuthResponse, Me } from '@aztrip/api';
import { isApiError, revokeSession, LOGOUT_FAILED } from '@aztrip/api';
import { api, B, setSessionExpiredHandler, tokenStore } from '../lib/api';

type Status = 'loading' | 'anonymous' | 'authenticated';

interface AuthState {
  status: Status;
  me: Me | null;
  /** Opens the session for someone who signed in on the marketplace. */
  handoff: (code: string) => Promise<void>;
  acceptInvite: (token: string, password: string, fullName?: string) => Promise<void>;
  switchCompany: (companyId: string) => Promise<void>;
  logout: () => Promise<void>;
  reload: () => Promise<void>;
  can: (permission: string) => boolean;
}

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [status, setStatus] = useState<Status>('loading');
  const [me, setMe] = useState<Me | null>(null);

  const apply = useCallback((r: AuthResponse) => {
    tokenStore.set({ accessToken: r.accessToken, refreshToken: r.refreshToken });
    setMe(r.me);
    setStatus('authenticated');
  }, []);

  const clear = useCallback(() => {
    tokenStore.set(null);
    setMe(null);
    setStatus('anonymous');
    qc.clear();
  }, [qc]);

  const reload = useCallback(async () => {
    setMe(await api.get<Me>(`${B}/auth/me`));
  }, []);

  useEffect(() => {
    setSessionExpiredHandler(clear);
    let cancelled = false;
    (async () => {
      if (!tokenStore.get()) return setStatus('anonymous');
      // A busy or unreachable server must not look like an expired session: retry a few times, and if it is still
      // down show the login page but keep the stored tokens, so the next load can pick the session back up.
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          if (!(await api.refresh())) return cancelled ? undefined : clear();
          const m = await api.get<Me>(`${B}/auth/me`);
          if (!cancelled) (setMe(m), setStatus('authenticated'));
          return;
        } catch (e) {
          if (cancelled) return;
          const transient = !isApiError(e) || e.status === 429 || e.status >= 500;
          if (!transient) return clear();
          if (attempt === 2) return setStatus('anonymous');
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
      handoff: async (code) => {
        const r = await api.post<AuthResponse>(`${B}/auth/handoff`, { token: code });
        qc.clear(); // whoever was signed in here before leaves nothing behind
        apply(r);
      },
      acceptInvite: async (token, password, fullName) => apply(await api.post<AuthResponse>(`${B}/auth/accept-invite`, { token, password, fullName })),
      switchCompany: async (companyId) => {
        apply(await api.post<AuthResponse>(`${B}/auth/switch-company`, { companyId }));
        qc.clear();
      },
      logout: async () => {
        try {
          if (tokenStore.get()) await revokeSession(async () => {
            const t = tokenStore.get();
            if (t) await api.post(`${B}/auth/logout`, { refreshToken: t.refreshToken });
          });
        } catch {
          window.alert(LOGOUT_FAILED);
          return;
        }
        clear();
      },
      reload,
      can: (p) => me?.permissions.includes(p) ?? false,
    }),
    [status, me, apply, clear, reload, qc],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth must be used inside <AuthProvider>');
  return v;
}

/** Renders children only when the signed-in user holds the permission. */
export function Can({ permission, children, fallback = null }: { permission: string; children: ReactNode; fallback?: ReactNode }) {
  return useAuth().can(permission) ? <>{children}</> : <>{fallback}</>;
}
