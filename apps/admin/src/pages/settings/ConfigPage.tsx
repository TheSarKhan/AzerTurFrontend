import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, CardHeader, Checkbox, DataTable, Field, Input, PageHeader, Select, Skeleton, useToast, type Column } from '@aztrip/ui';
import { errorMessage } from '@aztrip/api';
import { Pencil } from 'lucide-react';
import { useState } from 'react';
import { FormDialog, num, useSubmit } from '../../components/FormDialog';
import { StatusPill } from '../../components/StatusPill';
import { api, A } from '../../lib/api';
import { configLabels } from '../../lib/labels';
import type { ConfigItem, CurrencyItem, LanguageItem } from '../../lib/types';

const R = `${A}/reference`;
const isBool = (v: string) => v === 'true' || v === 'false';

function ConfigRow({ item }: { item: ConfigItem }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [value, setValue] = useState(item.value);
  const save = useMutation({
    mutationFn: () => api.put<ConfigItem>(`${R}/config/${item.key}`, { value: value.trim() }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['config'] }); toast.show({ tone: 'success', title: 'Parametr saxlanıldı' }); },
    onError: (e) => toast.show({ tone: 'danger', title: 'Saxlamaq alınmadı', description: errorMessage(e) }),
  });
  const percent = item.key === 'commission.default_percent';
  const invalid = percent ? !(Number(value) >= 0 && Number(value) <= 100 && value.trim() !== '') : value.trim() === '';
  const changed = value.trim() !== item.value;
  return (
    <li className="flex flex-col gap-3 border-b border-line py-4 last:border-0 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-fg">{configLabels[item.key] ?? item.description ?? item.key}</p>
        <p className="type-caption text-muted">{item.key}</p>
      </div>
      <div className="flex items-center gap-2">
        {isBool(item.value) ? (
          <Select className="w-32" aria-label={item.key} value={value} onChange={(e) => setValue(e.target.value)}><option value="true">Bəli</option><option value="false">Xeyr</option></Select>
        ) : (
          <Input className="w-32" aria-label={item.key} value={value} maxLength={500} inputMode={percent ? 'decimal' : undefined} onChange={(e) => setValue(e.target.value)} />
        )}
        <Button size="sm" disabled={!changed || invalid} loading={save.isPending} onClick={() => save.mutate()}>Saxla</Button>
      </div>
    </li>
  );
}

function RateDialog({ cur, onClose, onSaved }: { cur: CurrencyItem; onClose: () => void; onSaved: () => void }) {
  const [rate, setRate] = useState(String(cur.rateToAzn));
  const [active, setActive] = useState(cur.active);
  const r = num(rate);
  const { m, error, errors, run } = useSubmit(() => api.put(`${R}/currencies/${cur.code}`, { rateToAzn: r, active }), () => { onSaved(); onClose(); });
  const valid = r !== null && r > 0 && (cur.code !== 'AZN' || r === 1);
  return (
    <FormDialog title={`${cur.code}, ${cur.name}`} description="Məzənnə turların AZN ilə müqayisəli qiymətinə təsir edir. Dəyişəndə bütün turların AZN qiyməti yenidən hesablanır." onClose={onClose} formId="rate-form" onSubmit={(e) => run(e, valid)} loading={m.isPending} submitLabel="Saxla" error={error}>
      <Field label={`1 ${cur.code} neçə AZN`} required error={errors.rateToAzn ?? (cur.code === 'AZN' ? 'AZN məzənnəsi həmişə 1-dir' : undefined)}>
        <Input type="number" step="0.000001" min={0} value={rate} readOnly={cur.code === 'AZN'} onChange={(e) => setRate(e.target.value)} inputMode="decimal" />
      </Field>
      <Checkbox label="Valyuta aktivdir" checked={active} disabled={cur.code === 'AZN'} onChange={(e) => setActive(e.target.checked)} />
    </FormDialog>
  );
}

function LanguagesCard() {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({ queryKey: ['config', 'languages'], queryFn: () => api.get<LanguageItem[]>(`${R}/languages`) });
  const save = useMutation({
    mutationFn: ({ l, active, isDefault }: { l: LanguageItem; active: boolean; isDefault: boolean }) => api.put<LanguageItem>(`${R}/languages/${l.code}`, { active, isDefault }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['config', 'languages'] }); toast.show({ tone: 'success', title: 'Dil yeniləndi' }); },
    onError: (e) => toast.show({ tone: 'danger', title: 'Dəyişmək alınmadı', description: errorMessage(e) }),
  });
  const columns: Column<LanguageItem>[] = [
    { key: 'name', header: 'Dil', cell: (l) => <div className="py-1.5"><p className="font-semibold text-fg">{l.name}</p><p className="type-caption text-muted">{l.code}</p></div> },
    { key: 'def', header: 'Əsas dil', className: 'whitespace-nowrap', cell: (l) => (l.isDefault ? <StatusPill tone="info" size="sm">Əsas dil</StatusPill> : <span className="text-muted">—</span>) },
    { key: 'st', header: 'Status', className: 'whitespace-nowrap', cell: (l) => <StatusPill tone={l.active ? 'success' : 'neutral'} size="sm">{l.active ? 'Aktiv' : 'Deaktiv'}</StatusPill> },
    { key: 'act', header: '', align: 'right', className: 'whitespace-nowrap', cell: (l) => (
      <div className="flex justify-end gap-2">
        {!l.isDefault && l.active && <Button size="sm" variant="secondary" loading={save.isPending} onClick={() => save.mutate({ l, active: true, isDefault: true })}>Əsas et</Button>}
        {!l.isDefault && <Button size="sm" variant={l.active ? 'danger' : 'secondary'} loading={save.isPending} onClick={() => save.mutate({ l, active: !l.active, isDefault: false })}>{l.active ? 'Deaktiv et' : 'Aktiv et'}</Button>}
      </div>
    ) },
  ];
  return (
    <Card padded={false} className="overflow-hidden">
      <div className="p-4 md:p-6">
        <CardHeader title="Dillər" description="Saytda istifadəçiyə təklif olunan dillər. Əsas dil həmişə aktivdir." />
        <DataTable caption="Dillər" columns={columns} rows={q.data} rowKey={(l) => l.code} loading={q.isLoading} error={q.isError && !q.data} onRetry={() => void q.refetch()} />
      </div>
    </Card>
  );
}

export function ConfigPage() {
  const toast = useToast();
  const qc = useQueryClient();
  const [rate, setRate] = useState<CurrencyItem | null>(null);
  const config = useQuery({ queryKey: ['config', 'values'], queryFn: () => api.get<ConfigItem[]>(`${R}/config`) });
  const currencies = useQuery({ queryKey: ['config', 'currencies'], queryFn: () => api.get<CurrencyItem[]>(`${R}/currencies`) });

  const columns: Column<CurrencyItem>[] = [
    { key: 'code', header: 'Valyuta', cell: (c) => <div className="py-1.5"><p className="font-semibold text-fg">{c.code} <span className="font-normal text-muted">{c.symbol}</span></p><p className="type-caption text-muted">{c.name}</p></div> },
    { key: 'rate', header: 'AZN məzənnəsi', align: 'right', className: 'whitespace-nowrap', cell: (c) => <span className="num font-semibold text-fg">{c.rateToAzn}</span> },
    { key: 'st', header: 'Status', className: 'whitespace-nowrap', cell: (c) => <StatusPill tone={c.active ? 'success' : 'neutral'} size="sm">{c.active ? 'Aktiv' : 'Deaktiv'}</StatusPill> },
    { key: 'act', header: '', align: 'right', className: 'whitespace-nowrap', cell: (c) => <Button size="sm" variant="secondary" iconStart={<Pencil size={14} />} onClick={() => setRate(c)}>Dəyiş</Button> },
  ];
  return (
    <>
      <PageHeader title="Konfiqurasiya" description="Platformanın ümumi parametrləri və valyuta məzənnələri." breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Parametrlər' }, { label: 'Konfiqurasiya' }]} />
      <div className="grid gap-6">
        <Card>
          <CardHeader title="Ümumi parametrlər" description="Dəyişiklik yeni əməliyyatlara tətbiq olunur, əvvəlki qeydlər dəyişmir." />
          {config.isLoading ? <Skeleton className="h-48" /> : config.isError ? <Alert tone="danger" title="Parametrlər yüklənmədi">{errorMessage(config.error)}</Alert> : (
            <ul>{config.data?.map((c) => <ConfigRow key={c.key} item={c} />)}</ul>
          )}
        </Card>
        <Card padded={false} className="overflow-hidden">
          <div className="p-4 md:p-6">
            <CardHeader title="Valyutalar" description="Hər tur bir valyutada qiymətlənir. AZN müqayisə üçün əsasdır." />
            <DataTable caption="Valyutalar" columns={columns} rows={currencies.data} rowKey={(c) => c.code} loading={currencies.isLoading} error={currencies.isError && !currencies.data} onRetry={() => void currencies.refetch()} />
          </div>
        </Card>
        <LanguagesCard />
      </div>
      {rate && <RateDialog cur={rate} onClose={() => setRate(null)} onSaved={() => { void qc.invalidateQueries({ queryKey: ['config'] }); toast.show({ tone: 'success', title: 'Valyuta yeniləndi' }); }} />}
    </>
  );
}
