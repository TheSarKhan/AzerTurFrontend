import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AuthResponse, LoginRequest, Me, PartnerRegistration } from '@aztrip/api';
import { api, B, P, setSessionExpiredHandler, tokenStore } from '../lib/api';

type Status = 'loading' | 'anonymous' | 'authenticated';

interface AuthState {
  status: Status;
  me: Me | null;
  login: (r: LoginRequest) => Promise<void>;
  register: (r: PartnerRegistration) => Promise<void>;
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
      try {
        if (!(await api.refresh())) throw new Error('expired');
        const m = await api.get<Me>(`${B}/auth/me`);
        if (!cancelled) (setMe(m), setStatus('authenticated'));
      } catch {
        if (!cancelled) clear();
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
      login: async (r) => apply(await api.post<AuthResponse>(`${B}/auth/login`, r)),
      register: async (r) => apply(await api.post<AuthResponse>(`${P}/partners/register`, r)),
      acceptInvite: async (token, password, fullName) => apply(await api.post<AuthResponse>(`${B}/auth/accept-invite`, { token, password, fullName })),
      switchCompany: async (companyId) => {
        apply(await api.post<AuthResponse>(`${B}/auth/switch-company`, { companyId }));
        qc.clear();
      },
      logout: async () => {
        const t = tokenStore.get();
        try {
          if (t) await api.post(`${B}/auth/logout`, { refreshToken: t.refreshToken });
        } catch {
          /* the local session is cleared either way */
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
