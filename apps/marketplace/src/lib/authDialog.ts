import { useSyncExternalStore } from 'react';

/** The sign-in window. It opens on top of whatever page the visitor is on. */
export interface AuthRequest {
  mode: 'login' | 'register';
  /** page to open after signing in; without it the visitor stays where they are */
  next?: string;
  /** why we are asking, shown above the e-mail field */
  reason?: string;
  /** open even while a customer is signed in, to sign in with another account */
  switching?: boolean;
}

let current: AuthRequest | null = null;
const listeners = new Set<() => void>();
const set = (value: AuthRequest | null) => {
  current = value;
  listeners.forEach((l) => l());
};

export const openAuth = (request: Partial<AuthRequest> = {}) => set({ mode: 'login', ...request });
export const closeAuth = () => set(null);
export const useAuthRequest = () =>
  useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
  );
