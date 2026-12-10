import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, CardHeader, Checkbox, DataTable, Field, Input, PageHeader, Select, useToast, type Column, Facts } from '@aztrip/ui';
import { Pencil, Plus, Languages } from 'lucide-react';
import { useState } from 'react';
import { FormDialog, num, useSubmit } from '../../components/FormDialog';
import { StatusPill } from '../../components/StatusPill';
import { api, A } from '../../lib/api';
import type { CategoryItem, CityItem, CountryItem } from '../../lib/types';

const R = `${A}/reference`;
const active = (a: boolean) => <StatusPill tone={a ? 'success' : 'neutral'} size="sm">{a ? 'Aktiv' : 'Deaktiv'}</StatusPill>;

function Names({ f, set, errors }: { f: { nameAz: string; nameEn: string; nameRu: string }; set: (p: Partial<{ nameAz: string; nameEn: string; nameRu: string }>) => void; errors: Record<string, string> }) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Field label="Azərbaycanca" required error={errors.nameAz}><Input value={f.nameAz} maxLength={100} onChange={(e) => set({ nameAz: e.target.value })} autoFocus /></Field>
      <Field label="English" required error={errors.nameEn}><Input value={f.nameEn} maxLength={100} onChange={(e) => set({ nameEn: e.target.value })} /></Field>
      <Field label="Русский" required error={errors.nameRu}><Input value={f.nameRu} maxLength={100} onChange={(e) => set({ nameRu: e.target.value })} /></Field>
    </div>
  );
}
const namesOk = (f: { nameAz: string; nameEn: string; nameRu: string }) => Boolean(f.nameAz.trim() && f.nameEn.trim() && f.nameRu.trim());

function CategoryDialog({ item, onClose, onSaved }: { item: CategoryItem; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({ nameAz: item.nameAz, nameEn: item.nameEn, nameRu: item.nameRu, active: item.active });
  const { m, error, errors, run } = useSubmit(() => api.put(`${R}/categories/${item.id}`, { nameAz: f.nameAz.trim(), nameEn: f.nameEn.trim(), nameRu: f.nameRu.trim(), active: f.active }), () => { onSaved(); onClose(); });
  return (
    <FormDialog title="Kateqoriya" size="lg" onClose={onClose} formId="cat-form" onSubmit={(e) => run(e, namesOk(f))} loading={m.isPending} submitLabel="Saxla" error={error}>
      <Names f={f} set={(p) => setF({ ...f, ...p })} errors={errors} />
      <Checkbox label="Kateqoriya aktivdir" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} />
    </FormDialog>
  );
}

function CountryDialog({ item, onClose, onSaved }: { item: CountryItem | null; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({ code: item?.code ?? '', nameAz: item?.nameAz ?? '', nameEn: item?.nameEn ?? '', nameRu: item?.nameRu ?? '', active: item?.active ?? true });
  const { m, error, errors, run } = useSubmit(() => {
    const body = { code: f.code.trim().toUpperCase(), nameAz: f.nameAz.trim(), nameEn: f.nameEn.trim(), nameRu: f.nameRu.trim(), active: f.active };
    return item ? api.put(`${R}/countries/${item.id}`, body) : api.post(`${R}/countries`, body);
  }, () => { onSaved(); onClose(); });
  const valid = namesOk(f) && /^[A-Za-z]{2}$/.test(f.code.trim());
  return (
    <FormDialog title={item ? 'Ölkəni redaktə et' : 'Yeni ölkə'} size="lg" onClose={onClose} formId="country-form" onSubmit={(e) => run(e, valid)} loading={m.isPending} submitLabel="Saxla" error={error}>
      <Field label="Ölkə kodu" required error={errors.code} helper="İki hərf, məsələn AZ, TR"><Input className="w-28" value={f.code} maxLength={2} readOnly={Boolean(item)} onChange={(e) => setF({ ...f, code: e.target.value })} /></Field>
      <Names f={f} set={(p) => setF({ ...f, ...p })} errors={errors} />
      <Checkbox label="Ölkə aktivdir" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} />
    </FormDialog>
  );
}

function CityDialog({ item, countries, onClose, onSaved }: { item: CityItem | null; countries: CountryItem[]; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({ countryId: item?.countryId ?? '', nameAz: item?.nameAz ?? '', nameEn: item?.nameEn ?? '', nameRu: item?.nameRu ?? '', latitude: item?.latitude != null ? String(item.latitude) : '', longitude: item?.longitude != null ? String(item.longitude) : '', popular: item?.popular ?? false, active: item?.active ?? true });
  const lat = num(f.latitude);
  const lng = num(f.longitude);
  const { m, error, errors, run } = useSubmit(() => {
    const body = { countryId: f.countryId, nameAz: f.nameAz.trim(), nameEn: f.nameEn.trim(), nameRu: f.nameRu.trim(), latitude: lat, longitude: lng, popular: f.popular, active: f.active };
    return item ? api.put(`${R}/cities/${item.id}`, body) : api.post(`${R}/cities`, body);
  }, () => { onSaved(); onClose(); });
  const valid = namesOk(f) && Boolean(f.countryId) && (lat === null || Math.abs(lat) <= 90) && (lng === null || Math.abs(lng) <= 180);
  return (
    <FormDialog title={item ? 'Şəhəri redaktə et' : 'Yeni şəhər'} size="lg" onClose={onClose} formId="city-form" onSubmit={(e) => run(e, valid)} loading={m.isPending} submitLabel="Saxla" error={error}>
      <Field label="Ölkə" required error={errors.countryId}><Select value={f.countryId} onChange={(e) => setF({ ...f, countryId: e.target.value })}><option value="">Seçin</option>{countries.map((c) => <option key={c.id} value={c.id}>{c.nameAz}</option>)}</Select></Field>
      <Names f={f} set={(p) => setF({ ...f, ...p })} errors={errors} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Enlik" helper="-90 ilə 90 arası" error={errors.latitude}><Input type="number" step="any" value={f.latitude} onChange={(e) => setF({ ...f, latitude: e.target.value })} inputMode="decimal" /></Field>
        <Field label="Uzunluq" helper="-180 ilə 180 arası" error={errors.longitude}><Input type="number" step="any" value={f.longitude} onChange={(e) => setF({ ...f, longitude: e.target.value })} inputMode="decimal" /></Field>
      </div>
      <div className="flex flex-wrap gap-6">
        <Checkbox label="Populyar şəhər" checked={f.popular} onChange={(e) => setF({ ...f, popular: e.target.checked })} />
        <Checkbox label="Şəhər aktivdir" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} />
      </div>
    </FormDialog>
  );
}

export function ReferencePage() {
  const toast = useToast();
  const qc = useQueryClient();
  const [cat, setCat] = useState<CategoryItem | null>(null);
  const [country, setCountry] = useState<CountryItem | 'new' | null>(null);
  const [city, setCity] = useState<CityItem | 'new' | null>(null);
  const [countryFilter, setCountryFilter] = useState('');
  const categories = useQuery({ queryKey: ['reference', 'categories'], queryFn: () => api.get<CategoryItem[]>(`${R}/categories`) });
  const countries = useQuery({ queryKey: ['reference', 'countries'], queryFn: () => api.get<CountryItem[]>(`${R}/countries`) });
  const cities = useQuery({ queryKey: ['reference', 'cities'], queryFn: () => api.get<CityItem[]>(`${R}/cities`) });
  const refresh = (msg: string) => () => { void qc.invalidateQueries({ queryKey: ['reference'] }); toast.show({ tone: 'success', title: msg }); };
  const countryName = (id: string) => countries.data?.find((c) => c.id === id)?.nameAz ?? '—';

  const catCols: Column<CategoryItem>[] = [
    { key: 'n', header: 'Kateqoriya', cell: (c) => <div className="py-1.5"><p className="font-semibold text-fg">{c.nameAz}</p><p className="type-caption text-muted"><Facts items={[[Languages, c.nameEn], [Languages, c.nameRu]]} /></p></div> },
    { key: 'mode', header: 'Rejim', hideOnMobile: true, cell: (c) => <span className="text-fg-2">{c.mode === 'CATALOG' ? 'Kataloq' : 'Sorğu əsaslı'}</span> },
    { key: 'st', header: 'Status', cell: (c) => active(c.active) },
    { key: 'a', header: '', align: 'right', cell: (c) => <Button size="sm" variant="secondary" iconStart={<Pencil size={14} />} onClick={() => setCat(c)}>Redaktə</Button> },
  ];
  const countryCols: Column<CountryItem>[] = [
    { key: 'n', header: 'Ölkə', cell: (c) => <div className="py-1.5"><p className="font-semibold text-fg">{c.nameAz}</p><p className="type-caption text-muted"><Facts items={[[Languages, c.nameEn], [Languages, c.nameRu]]} /></p></div> },
    { key: 'code', header: 'Kod', hideOnMobile: true, cell: (c) => <span className="num text-fg-2">{c.code}</span> },
    { key: 'st', header: 'Status', cell: (c) => active(c.active) },
    { key: 'a', header: '', align: 'right', cell: (c) => <Button size="sm" variant="secondary" iconStart={<Pencil size={14} />} onClick={() => setCountry(c)}>Redaktə</Button> },
  ];
  const cityRows = cities.data?.filter((c) => !countryFilter || c.countryId === countryFilter);
  const cityCols: Column<CityItem>[] = [
    { key: 'n', header: 'Şəhər', cell: (c) => <div className="py-1.5"><p className="font-semibold text-fg">{c.nameAz}</p><p className="type-caption text-muted"><Facts items={[[Languages, c.nameEn], [Languages, c.nameRu]]} /></p></div> },
    { key: 'country', header: 'Ölkə', hideOnMobile: true, cell: (c) => <span className="text-fg-2">{countryName(c.countryId)}</span> },
    { key: 'pop', header: 'Populyar', hideOnMobile: true, cell: (c) => <span className="text-fg-2">{c.popular ? 'Bəli' : 'Xeyr'}</span> },
    { key: 'st', header: 'Status', cell: (c) => active(c.active) },
    { key: 'a', header: '', align: 'right', cell: (c) => <Button size="sm" variant="secondary" iconStart={<Pencil size={14} />} onClick={() => setCity(c)}>Redaktə</Button> },
  ];

  return (
    <>
      <PageHeader title="Arayış məlumatları" description="Kateqoriyalar, ölkələr və şəhərlər. Tur yaradılarkən bu siyahılardan seçilir." breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Parametrlər' }, { label: 'Arayış məlumatları' }]} />
      <div className="grid gap-6">
        <Card padded={false} className="overflow-hidden"><div className="p-4 md:p-6">
          <CardHeader title="Kateqoriyalar" description="Yeni kateqoriya sistem səviyyəsində əlavə olunur, burada adlarını və aktivliyini dəyişmək olar." />
          <DataTable caption="Kateqoriyalar" columns={catCols} rows={categories.data} rowKey={(c) => c.id} loading={categories.isLoading} error={categories.isError && !categories.data} onRetry={() => void categories.refetch()} />
        </div></Card>
        <Card padded={false} className="overflow-hidden"><div className="p-4 md:p-6">
          <CardHeader title="Ölkələr" action={<Button size="sm" iconStart={<Plus size={16} />} onClick={() => setCountry('new')}>Yeni ölkə</Button>} />
          <DataTable caption="Ölkələr" columns={countryCols} rows={countries.data} rowKey={(c) => c.id} loading={countries.isLoading} error={countries.isError && !countries.data} onRetry={() => void countries.refetch()} />
        </div></Card>
        <Card padded={false} className="overflow-hidden"><div className="p-4 md:p-6">
          <CardHeader title="Şəhərlər" action={<Button size="sm" iconStart={<Plus size={16} />} onClick={() => setCity('new')}>Yeni şəhər</Button>} />
          <div className="mb-4 w-56"><Select aria-label="Ölkə" value={countryFilter} onChange={(e) => setCountryFilter(e.target.value)}><option value="">Bütün ölkələr</option>{countries.data?.map((c) => <option key={c.id} value={c.id}>{c.nameAz}</option>)}</Select></div>
          <DataTable caption="Şəhərlər" columns={cityCols} rows={cityRows} rowKey={(c) => c.id} loading={cities.isLoading} error={cities.isError && !cities.data} onRetry={() => void cities.refetch()} filtered={Boolean(countryFilter)} />
        </div></Card>
      </div>
      {cat && <CategoryDialog item={cat} onClose={() => setCat(null)} onSaved={refresh('Kateqoriya saxlanıldı')} />}
      {country && <CountryDialog item={country === 'new' ? null : country} onClose={() => setCountry(null)} onSaved={refresh('Ölkə saxlanıldı')} />}
      {city && countries.data && <CityDialog item={city === 'new' ? null : city} countries={countries.data} onClose={() => setCity(null)} onSaved={refresh('Şəhər saxlanıldı')} />}
    </>
  );
}
