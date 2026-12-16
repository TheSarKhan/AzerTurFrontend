import { DateField, dayFromToday } from '../components/DateField';
import { DestinationSelect } from '../components/DestinationSelect';
import { useInfiniteQuery } from '@tanstack/react-query';
import { LayoutGrid, List, Search, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { TourGrid, TourGridSkeleton } from '../components/TourCard';
import { Crumb, Dialog, Empty, ErrorBox, useTitle } from '../components/ui';
import { api, P } from '../lib/api';
import { MEAL_OPTIONS } from '../lib/format';
import { useCategories } from '../lib/queries';
import type { Page, TourCardData } from '../lib/types';

const SORTS: [string, string][] = [['', 'Tövsiyə edilən'], ['price_asc', 'Qiymət: artan'], ['price_desc', 'Qiymət: azalan'], ['departure', 'Ən yaxın tarix'], ['newest', 'Ən yeni']];
const PAGE = 12;
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const RULES: Record<string, RegExp> = {
  city: ID, country: ID,
  min: /^\d{1,9}$/, max: /^\d{1,9}$/, date: /^\d{4}-\d{2}-\d{2}$/, until: /^\d{4}-\d{2}-\d{2}$/, duration: /^[1-9]\d?$/, stars: /^[1-5]$/, travelers: /^[1-9]$/,
};
const NO_FILTERS = { category: '', min: '', max: '', date: '', until: '', duration: '', stars: '', meal: '' };

interface Draft { category: string; min: string; max: string; date: string; until: string; duration: string; stars: string; meal: string; discount: boolean }

export function ToursPage() {
  const [sp, setSp] = useSearchParams();
  const categories = useCategories();
  // a hand-edited address must not break the list: anything that is not a valid value is ignored
  const g = (k: string) => {
    const v = sp.get(k) ?? '';
    const rule = RULES[k];
    return rule && !rule.test(v) ? '' : v;
  };
  const [text, setText] = useState(g('q'));
  const [filter, setFilter] = useState(false);
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const draftOf = (): Draft => ({ category: g('category'), min: g('min'), max: g('max'), date: g('date'), until: g('until'), duration: g('duration'), stars: g('stars'), meal: g('meal'), discount: g('discount') === '1' });
  const [draft, setDraft] = useState<Draft>(draftOf);

  function patch(next: Record<string, string>) {
    const p = new URLSearchParams(sp);
    for (const [k, v] of Object.entries(next)) (v ? p.set(k, v) : p.delete(k));
    setSp(p, { replace: true });
  }
  // typing in the search box updates the URL once the visitor pauses
  useEffect(() => {
    const t = setTimeout(() => text.trim() !== g('q') && patch({ q: text.trim() }), 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  const category = categories.data?.find((c) => c.code === g('category'));
  useTitle(category?.nameAz ?? 'Turlar');

  const key = sp.toString();
  const list = useInfiniteQuery({
    queryKey: ['tours', key],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      api.get<Page<TourCardData>>(`${P}/tours`, {
        q: g('q'), cityId: g('city'), countryId: g('country'), category: g('category'), budgetMin: g('min'), budgetMax: g('max'), dateFrom: g('date'), dateTo: g('until'), travelers: g('travelers'),
        durationMin: g('duration'), durationMax: g('duration'), minStars: g('stars'), meals: g('meal') ? [g('meal')] : undefined,
        discount: g('discount') === '1' ? true : undefined, sort: g('sort'), page: pageParam, size: PAGE,
      }),
    getNextPageParam: (last) => (last.hasNext ? last.page + 1 : undefined),
  });
  const items = list.data?.pages.flatMap((p) => p.items) ?? [];
  const total = list.data?.pages[0]?.totalElements ?? 0;

  return (
    <main className="shell page-content">
      <Crumb items={[[category?.nameAz ?? 'Bütün turlar']]} />
      <div className="results-title">
        <div>
          <h1>{category?.nameAz ?? 'Səyahətini burada tap'}</h1>
          <p>Müxtəlif istiqamətlərə təklifləri araşdır və müqayisə et.</p>
        </div>
      </div>
      <div className="results-toolbar">
        <form className="result-search" onSubmit={(e) => { e.preventDefault(); patch({ q: text.trim() }); }}>
          <Search size={19} />
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="İstiqamət və ya tur axtar" aria-label="İstiqamət və ya tur axtar" />
        </form>
        <DestinationSelect className="sort where" city={g('city')} country={g('country')} onChange={patch} />
        <button className="outline" onClick={() => { setDraft(draftOf()); setFilter(true); }}>
          <SlidersHorizontal size={18} /> Filtrlər
        </button>
        <select className="sort" aria-label="Sıralama" value={g('sort')} onChange={(e) => patch({ sort: e.target.value })}>
          {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <div className="view-switch">
          <button aria-label="Şəbəkə görünüşü" aria-pressed={view === 'grid'} onClick={() => setView('grid')}><LayoutGrid size={18} /></button>
          <button aria-label="Siyahı görünüşü" aria-pressed={view === 'list'} onClick={() => setView('list')}><List size={18} /></button>
        </div>
      </div>

      {list.isError ? (
        <ErrorBox message="Turlar yüklənmədi. İnternet bağlantısını yoxlayıb yenidən cəhd edin." onRetry={() => void list.refetch()} />
      ) : list.isLoading ? (
        <TourGridSkeleton count={6} />
      ) : items.length === 0 ? (
        <Empty image="empty-search" title="Nəticə tapılmadı" copy="Axtarış və filtr seçimlərini dəyişib yenidən yoxla." to="/tours" action="Bütün turlara bax" />
      ) : (
        <>
          <div className="results-count">{total} tur</div>
          <TourGrid items={items} list={view === 'list'} />
          {list.hasNextPage && (
            <div className="load-more">
              <button className="outline" disabled={list.isFetchingNextPage} onClick={() => void list.fetchNextPage()}>
                {list.isFetchingNextPage ? 'Yüklənir...' : 'Daha çox göstər'}
              </button>
            </div>
          )}
        </>
      )}

      <Dialog
        open={filter}
        onClose={() => setFilter(false)}
        title="Filtrlər"
        actions={
          <>
            <button className="text-button" onClick={() => { setDraft({ ...NO_FILTERS, discount: false }); patch({ ...NO_FILTERS, discount: '' }); }}>Təmizlə</button>
            <button className="primary" onClick={() => { patch({ category: draft.category, min: draft.min, max: draft.max, date: draft.date, until: draft.until, duration: draft.duration, stars: draft.stars, meal: draft.meal, discount: draft.discount ? '1' : '' }); setFilter(false); }}>
              Nəticələri göstər
            </button>
          </>
        }
      >
        <div className="filter-body">
          <label>
            Kateqoriya
            <select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
              <option value="">Bütün kateqoriyalar</option>
              {categories.data?.filter((c) => c.mode === 'CATALOG').map((c) => <option key={c.code} value={c.code}>{c.nameAz}</option>)}
            </select>
          </label>
          <div className="form-columns">
            <label>Minimum qiymət (₼)<input type="number" min="0" value={draft.min} onChange={(e) => setDraft({ ...draft, min: e.target.value })} /></label>
            <label>Maksimum qiymət (₼)<input type="number" min="0" value={draft.max} onChange={(e) => setDraft({ ...draft, max: e.target.value })} /></label>
          </div>
          <div className="form-columns">
            <label>Gediş tarixi<DateField label="Gediş tarixi" min={dayFromToday()} value={draft.date} onChange={(date) => setDraft((d) => ({ ...d, date, until: date && d.until && d.until < date ? '' : d.until }))} /></label>
            <label>Qayıdış tarixi<DateField label="Qayıdış tarixi" min={draft.date || dayFromToday()} value={draft.until} onChange={(until) => setDraft((d) => ({ ...d, until }))} /></label>
          </div>
          <div className="form-columns">
            <label>
              Müddət
              <select value={draft.duration} onChange={(e) => setDraft({ ...draft, duration: e.target.value })}>
                <option value="">İstənilən müddət</option>
                {[1, 2, 3, 4, 5, 7, 8].map((n) => <option key={n} value={n}>{n} gün</option>)}
              </select>
            </label>
            <label>
              Otel ulduzu
              <select value={draft.stars} onChange={(e) => setDraft({ ...draft, stars: e.target.value })}>
                <option value="">Hamısı</option>
                {[3, 4, 5].map((n) => <option key={n} value={n}>{n} ulduz və yuxarı</option>)}
              </select>
            </label>
          </div>
          <label>
            Qidalanma
            <select value={draft.meal} onChange={(e) => setDraft({ ...draft, meal: e.target.value })}>
              <option value="">Hamısı</option>
              {MEAL_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          <label className="filter-check">
            <input type="checkbox" checked={draft.discount} onChange={(e) => setDraft({ ...draft, discount: e.target.checked })} /> Yalnız endirimli turlar
          </label>
        </div>
      </Dialog>
    </main>
  );
}
