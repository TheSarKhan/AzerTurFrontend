import { useSyncExternalStore } from 'react';

/** Tiny localStorage-backed store: the same state across components and browser tabs, safe when storage is blocked. */
export function createStore<T>(key: string, initial: T) {
  let cache: T = read();
  const listeners = new Set<() => void>();

  function read(): T {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  }
  function emit() {
    listeners.forEach((l) => l());
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (e) => {
      if (e.key === key) {
        cache = read();
        emit();
      }
    });
  }
  return {
    get: () => cache,
    set(next: T) {
      cache = next;
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* storage blocked: state lives until reload */
      }
      emit();
    },
    use: () =>
      useSyncExternalStore(
        (cb) => {
          listeners.add(cb);
          return () => listeners.delete(cb);
        },
        () => cache,
        () => initial,
      ),
  };
}
