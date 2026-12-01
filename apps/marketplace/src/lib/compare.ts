import { createStore } from './store';

const store = createStore<string[]>('aztrip-compare-v2', []);
export const MAX_COMPARE = 4;

export function useCompare() {
  const slugs = store.use();
  return {
    slugs,
    has: (slug: string) => slugs.includes(slug),
    toggle(slug: string) {
      const cur = store.get();
      if (cur.includes(slug)) store.set(cur.filter((s) => s !== slug));
      else if (cur.length < MAX_COMPARE) store.set([...cur, slug]);
    },
    clear: () => store.set([]),
  };
}
