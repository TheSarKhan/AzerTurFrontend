import { ApiClient, type Tokens } from '@aztrip/api';

const REFRESH_KEY = 'aztrip.customer.refresh';
let access: string | null = null;

function readRefresh(): string | null {
  try {
    return localStorage.getItem(REFRESH_KEY);
  } catch {
    return null;
  }
}

/** Access token lives in memory only; the refresh token is kept so a reload does not sign the visitor out. */
export const tokenStore = {
  get(): Tokens | null {
    const refreshToken = readRefresh();
    return refreshToken ? { accessToken: access ?? '', refreshToken } : null;
  },
  set(t: Tokens | null) {
    access = t?.accessToken ?? null;
    try {
      if (t) localStorage.setItem(REFRESH_KEY, t.refreshToken);
      else localStorage.removeItem(REFRESH_KEY);
    } catch {
      /* storage unavailable: the session lasts until reload */
    }
  },
};

let onExpired: () => void = () => {};
export function setSessionExpiredHandler(fn: () => void) {
  onExpired = fn;
}

export const API_BASE: string = import.meta.env.VITE_API_URL ?? '';
export const api = new ApiClient({ baseUrl: API_BASE, authPath: '/api/v1/auth', tokens: tokenStore, onSessionExpired: () => onExpired() });

export const P = '/api/v1/public';
export const ME = '/api/v1/me';
export const AUTH = '/api/v1/auth';

/** Public URL of an uploaded file (tour photos, logos). */
export const fileUrl = (id: string | null | undefined): string | null => (id ? `${API_BASE}${P}/files/${id}` : null);

/** The company panel lives on its own address. */
export const BUSINESS_URL: string = import.meta.env.VITE_BUSINESS_URL ?? 'https://business.aztrip.online';
