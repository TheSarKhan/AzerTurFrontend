import { ApiClient, type Tokens } from '@aztrip/api';

const REFRESH_KEY = 'aztrip.business.refresh';

let access: string | null = null;

function readRefresh(): string | null {
  try {
    return localStorage.getItem(REFRESH_KEY);
  } catch {
    return null;
  }
}

/** Access token lives in memory only; the refresh token is kept so a reload does not sign the user out. */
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
      /* storage unavailable: session lasts until reload */
    }
  },
};

let onExpired: () => void = () => {};
export function setSessionExpiredHandler(fn: () => void) {
  onExpired = fn;
}

export const api = new ApiClient({
  baseUrl: import.meta.env.VITE_API_URL ?? '',
  authPath: '/api/v1/business/auth',
  tokens: tokenStore,
  onSessionExpired: () => onExpired(),
});

export const B = '/api/v1/business';
export const MARKETPLACE_URL: string = import.meta.env.VITE_MARKETPLACE_URL ?? 'https://aztrip.online';
export const P = '/api/v1/public';
