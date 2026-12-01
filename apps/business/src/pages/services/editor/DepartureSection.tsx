import { useMutation } from '@tanstack/react-query';
import { Alert, Button, ConfirmDialog, DataTable, DatePicker, Drawer, Field, FormStack, IconButton, Input, Select, StatusText, formatDate, formatMoney, useToast, type Column } from '@aztrip/ui';
import type { DepartureInput, DepartureView, TourEditor } from '@aztrip/api';
import { errorMessage } from '@aztrip/api';
import { CalendarPlus, CalendarRange, Copy, Pencil, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { api, B } from '../../../lib/api';
import { fieldErrors } from '../../../lib/form';
import { BulkDeparturesDrawer } from './BulkDepartures';
import { PriceFields, toPrices, toRows, type Prices } from './PriceFields';

function DepartureDrawer({ tour, editing, template, onClose, onSaved }: { tour: TourEditor; editing: DepartureView | null | 'new'; template?: DepartureView | null; onClose: () => void; onSaved: (t: TourEditor) => void }) {
  const perPackage = tour.base.priceMode === 'PER_PACKAGE';
  const existing = editing && editing !== 'new' ? editing : null;
  const seed = existing ?? template ?? null;
  const [date, setDate] = useState<string | null>(existing?.departureDate ?? null);
  const [ret, setRet] = useState<string | null>(existing?.returnDate ?? null);
  const [capacity, setCapacity] = useState(String(seed?.capacity ?? 20));
  const [status, setStatus] = useState<'OPEN' | 'CLOSED'>(seed?.status ?? 'OPEN');
  const [note, setNote] = useState(seed?.note ?? '');
  const [prices, setPrices] = useState<Prices>(() => toPrices(seed?.prices ?? [], tour.rooms));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const today = new Date().toISOString().slice(0, 10);

  const save = useMutation({
    mutationFn: () => {
      const body: DepartureInput = { departureDate: date!, returnDate: ret, capacity: Number(capacity), status, note: note.trim() || null, prices: toRows(prices, perPackage) };
      return existing ? api.put<TourEditor>(`${B}/tours/${tour.id}/departures/${existing.id}`, body) : api.post<TourEditor>(`${B}/tours/${tour.id}/departures`, body);
    },
    onSuccess: (t) => { onSaved(t); onClose(); },
    onError: (e) => { setErrors(fieldErrors(e)); setError(errorMessage(e)); },
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    const local: Record<string, string> = {};
    if (!date) local.departureDate = 'Yola düşmə tarixi seçin';
    if (ret && date && ret < date) local.returnDate = 'Qayıdış tarixi yola düşmədən əvvəl ola bilməz';
    if (!/^\d+$/.test(capacity) || Number(capacity) < 1) local.capacity = 'Yer sayı müsbət tam ədəd olmalıdır';
    if (existing && Number(capacity) < existing.held + existing.confirmed) local.capacity = `Artıq ${existing.held + existing.confirmed} yer rezerv olunub`;
    if (perPackage ? prices.pkg.trim() === '' : prices.adult.trim() === '') local.prices = perPackage ? 'Paket qiyməti tələb olunur' : 'Böyük üçün qiymət tələb olunur';
    setErrors(local);
    setError(null);
    if (Object.keys(local).length === 0) save.mutate();
  }
  return (
    <Drawer open={editing !== null} onClose={onClose} title={existing ? 'Tarixi redaktə et' : template ? 'Tarixi kopyala' : 'Tarix əlavə et'} width={520}
      footer={<><Button variant="secondary" onClick={onClose}>Ləğv et</Button><Button type="submit" form="departure-form" loading={save.isPending}>Saxla</Button></>}>
      <form id="departure-form" onSubmit={submit} noValidate>
        <FormStack>
          {error && !Object.keys(errors).length && <Alert tone="danger">{error}</Alert>}
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Yola düşmə" error={errors.departureDate} required helper={date && tour.departures.some((d) => d.departureDate === date && d.id !== existing?.id) ? 'Bu tarix artıq əlavə edilib. Eyni gün ikinci qrup üçün davam edə bilərsiniz.' : undefined}><DatePicker value={date} onChange={setDate} min={existing ? undefined : today} label="Yola düşmə tarixi" /></Field>
            <Field label="Qayıdış" error={errors.returnDate}><DatePicker value={ret} onChange={setRet} min={date ?? undefined} label="Qayıdış tarixi" /></Field>
            <Field label="Yer sayı" error={errors.capacity} required helper={existing ? `Rezerv: ${existing.held + existing.confirmed}` : undefined}><Input type="number" min={1} value={capacity} onChange={(e) => setCapacity(e.target.value)} /></Field>
            <Field label="Status"><Select value={status} onChange={(e) => setStatus(e.target.value as 'OPEN' | 'CLOSED')}><option value="OPEN">Açıq</option><option value="CLOSED">Bağlı</option></Select></Field>
          </div>
          <PriceFields tour={tour} prices={prices} setPrices={setPrices} error={errors.prices} />
          <Field label="Qeyd" helper="Müştəriyə göstərilmir"><Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} /></Field>
        </FormStack>
      </form>
    </Drawer>
  );
}

export function DepartureList({ tour, onChange, locked }: { tour: TourEditor; onChange: (t: TourEditor) => void; locked: boolean }) {
  const toast = useToast();
  const [editing, setEditing] = useState<DepartureView | 'new' | null>(null);
  const [template, setTemplate] = useState<DepartureView | null>(null);
  const [bulk, setBulk] = useState(false);
  const [removing, setRemoving] = useState<DepartureView | null>(null);
  const remove = useMutation({
    mutationFn: (id: string) => api.delete<TourEditor>(`${B}/tours/${tour.id}/departures/${id}`),
    onSuccess: (t) => { onChange(t); toast.show({ tone: 'success', title: 'Tarix silindi' }); },
    onError: (e) => toast.show({ tone: 'danger', title: errorMessage(e) }),
    onSettled: () => setRemoving(null),
  });
  const baseRows = (d: DepartureView) => d.prices.filter((p) => p.roomOptionId === null);
  const columns: Column<DepartureView>[] = [
    { key: 'date', header: 'Yola düşmə', cell: (d) => <span className="font-semibold">{formatDate(d.departureDate)}</span> },
    { key: 'ret', header: 'Qayıdış', hideOnMobile: true, cell: (d) => (d.returnDate ? formatDate(d.returnDate) : <span className="text-muted">Göstərilməyib</span>) },
    { key: 'cap', header: 'Yer', align: 'right', cell: (d) => <span><span className="font-semibold">{d.available}</span><span className="text-muted"> boş / {d.capacity}</span></span> },
    { key: 'price', header: 'Qiymət', align: 'right', hideOnMobile: true, cell: (d) => { const p = baseRows(d).filter((x) => x.passengerType === 'ADULT' || x.passengerType === 'PACKAGE')[0]; return p ? formatMoney(p.amount, tour.base.currency) : <span className="text-danger">Təyin edilməyib</span>; } },
    { key: 'status', header: 'Status', cell: (d) => <StatusText tone={d.status === 'OPEN' ? 'success' : 'neutral'}>{d.status === 'OPEN' ? 'Açıq' : 'Bağlı'}</StatusText> },
    { key: 'actions', header: <span className="sr-only">Əməliyyatlar</span>, align: 'right', width: '144px', cell: (d) => !locked && (
      <div className="flex justify-end gap-1"><IconButton label="Redaktə et" onClick={() => { setTemplate(null); setEditing(d); }}><Pencil size={18} /></IconButton><IconButton label="Kopyala" onClick={() => { setTemplate(d); setEditing('new'); }}><Copy size={18} /></IconButton><IconButton label="Sil" onClick={() => setRemoving(d)}><Trash2 size={18} /></IconButton></div>
    ) },
  ];
  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="type-p-card text-fg">Tarixlər <span className="num font-normal text-muted">({tour.departures.length})</span></h3>
        {!locked && <div className="flex flex-wrap gap-2"><Button size="sm" variant="secondary" iconStart={<CalendarRange size={16} />} onClick={() => setBulk(true)}>Bir neçə tarix</Button><Button size="sm" variant="secondary" iconStart={<CalendarPlus size={16} />} onClick={() => { setTemplate(null); setEditing('new'); }}>Tarix əlavə et</Button></div>}
      </div>
      <DataTable caption="Tarixlər" columns={columns} rows={tour.departures} rowKey={(d) => d.id}
        emptyState={<div className="flex flex-wrap items-center justify-between gap-3 p-5"><p className="type-p-body text-fg-2">Rezervasiya üçün ən azı bir gələcək tarix və qiymət lazımdır.</p>{!locked && <Button iconStart={<CalendarPlus size={18} />} onClick={() => setEditing('new')}>Tarix əlavə et</Button>}</div>} />
      {editing !== null && <DepartureDrawer key={editing === 'new' ? `new-${template?.id ?? ''}` : editing.id} tour={tour} editing={editing} template={template} onClose={() => { setEditing(null); setTemplate(null); }} onSaved={onChange} />}
      {bulk && <BulkDeparturesDrawer tour={tour} onClose={() => setBulk(false)} onSaved={onChange} />}
      <ConfirmDialog open={removing !== null} onClose={() => setRemoving(null)} destructive title="Tarixi sil" description={removing ? `${formatDate(removing.departureDate)} tarixi silinəcək. Rezervasiyası olan tarix silinmir, onu bağlaya bilərsiniz.` : undefined} confirmLabel="Sil" loading={remove.isPending} onConfirm={() => removing && remove.mutate(removing.id)} />
    </div>
  );
}
