import { api, ME, tokenStore } from './api';
import { createStore } from './store';
import type { TourCardData } from './types';

/** Saved tours keep a small snapshot of their card, so the list works for guests without any account. */
const store = createStore<Record<string, TourCardData>>('aztrip-favorites-v2', {});

export function useFavorites() {
  const saved = store.use();
  return {
    saved,
    ids: Object.keys(saved),
    has: (id: string) => id in saved,
    toggle(card: TourCardData) {
      const cur = store.get();
      const adding = !(card.id in cur);
      if (adding) store.set({ ...cur, [card.id]: card });
      else {
        const { [card.id]: _gone, ...rest } = cur;
        store.set(rest);
      }
      if (tokenStore.get()) void (adding ? api.put(`${ME}/favorites/${card.id}`) : api.delete(`${ME}/favorites/${card.id}`)).catch(() => undefined);
    },
  };
}

/** After sign-in: what was saved on this device joins the account, and the account's list comes back. */
export async function syncFavoritesAfterLogin(): Promise<void> {
  try {
    const local = Object.keys(store.get());
    if (local.length) await api.post(`${ME}/favorites/sync`, { tourIds: local });
    const cards = await api.get<{ items: TourCardData[] }>(`${ME}/favorites`, { size: 100 });
    store.set(Object.fromEntries(cards.items.map((c) => [c.id, c])));
  } catch {
    /* the local list keeps working */
  }
}

export function clearFavorites() {
  store.set({});
}
