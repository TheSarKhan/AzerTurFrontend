import { useMutation } from '@tanstack/react-query';
import { Alert, Button, ConfirmDialog, DataTable, DatePicker, Drawer, Field, FormStack, IconButton, Input, Select, StatusText, formatDate, formatMoney, useToast, type Column } from '@aztrip/ui';
import type { DepartureInput, DepartureView, PriceRow, RoomView, TourEditor } from '@aztrip/api';
import { errorMessage } from '@aztrip/api';
import { CalendarPlus, Pencil, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { api, B } from '../../../lib/api';
import { fieldErrors } from '../../../lib/form';

type Prices = { adult: string; child: string; infant: string; pkg: string; rooms: Record<string, { adult: string; child: string }> };

const amount = (rows: PriceRow[], type: PriceRow['passengerType'], room: string | null) => {
  const v = rows.find((r) => r.passengerType === type && (r.roomOptionId ?? null) === room)?.amount;
  return v === undefined ? '' : String(v);
};

function toPrices(rows: PriceRow[], rooms: RoomView[]): Prices {
  return {
    adult: amount(rows, 'ADULT', null), child: amount(rows, 'CHILD', null), infant: amount(rows, 'INFANT', null), pkg: amount(rows, 'PACKAGE', null),
    rooms: Object.fromEntries(rooms.map((r) => [r.id, { adult: amount(rows, 'ADULT', r.id), child: amount(rows, 'CHILD', r.id) }])),
  };
}

function toRows(p: Prices, perPackage: boolean): PriceRow[] {
  const rows: PriceRow[] = [];
  const add = (type: PriceRow['passengerType'], room: string | null, v: string) => {
    if (v.trim() !== '' && !Number.isNaN(Number(v))) rows.push({ roomOptionId: room, passengerType: type, amount: Number(v) });
  };
  if (perPackage) add('PACKAGE', null, p.pkg);
  else {
    add('ADULT', null, p.adult); add('CHILD', null, p.child); add('INFANT', null, p.infant);
    for (const [id, v] of Object.entries(p.rooms)) { add('ADULT', id, v.adult); add('CHILD', id, v.child); }
  }
  return rows;
}

function DepartureDrawer({ tour, editing, onClose, onSaved }: { tour: TourEditor; editing: DepartureView | null | 'new'; onClose: () => void; onSaved: (t: TourEditor) => void }) {
  const perPackage = tour.base.priceMode === 'PER_PACKAGE';
  const existing = editing && editing !== 'new' ? editing : null;
  const [date, setDate] = useState<string | null>(existing?.departureDate ?? null);
  const [ret, setRet] = useState<string | null>(existing?.returnDate ?? null);
  const [capacity, setCapacity] = useState(String(existing?.capacity ?? 20));
  const [status, setStatus] = useState<'OPEN' | 'CLOSED'>(existing?.status ?? 'OPEN');
  const [note, setNote] = useState(existing?.note ?? '');
  const [prices, setPrices] = useState<Prices>(() => toPrices(existing?.prices ?? [], tour.rooms));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const today = new Date().toISOString().slice(0, 10);
  const cur = tour.base.currency;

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
  const money = (k: keyof Omit<Prices, 'rooms'>, label: string, required?: boolean) => (
    <Field label={`${label}, ${cur}`} required={required}><Input type="number" min={0} step="0.01" inputMode="decimal" value={prices[k]} onChange={(e) => setPrices({ ...prices, [k]: e.target.value })} /></Field>
  );

  return (
    <Drawer open={editing !== null} onClose={onClose} title={existing ? 'Tarixi redaktə et' : 'Tarix əlavə et'} width={520}
      footer={<><Button variant="secondary" onClick={onClose}>Ləğv et</Button><Button type="submit" form="departure-form" loading={save.isPending}>Saxla</Button></>}>
      <form id="departure-form" onSubmit={submit} noValidate>
        <FormStack>
          {error && !Object.keys(errors).length && <Alert tone="danger">{error}</Alert>}
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Yola düşmə" error={errors.departureDate} required><DatePicker value={date} onChange={setDate} min={existing ? undefined : today} label="Yola düşmə tarixi" /></Field>
            <Field label="Qayıdış" error={errors.returnDate}><DatePicker value={ret} onChange={setRet} min={date ?? undefined} label="Qayıdış tarixi" /></Field>
            <Field label="Yer sayı" error={errors.capacity} required helper={existing ? `Rezerv: ${existing.held + existing.confirmed}` : undefined}><Input type="number" min={1} value={capacity} onChange={(e) => setCapacity(e.target.value)} /></Field>
            <Field label="Status"><Select value={status} onChange={(e) => setStatus(e.target.value as 'OPEN' | 'CLOSED')}><option value="OPEN">Açıq</option><option value="CLOSED">Bağlı</option></Select></Field>
          </div>
          <div className="border-t border-line pt-5">
            <h3 className="type-p-card mb-1 text-fg">Qiymətlər</h3>
            <p className="type-p-body mb-4 text-fg-2">{perPackage ? 'Paket qiyməti seçilmiş otaq növü üçün də eyni olur.' : 'Böyük qiyməti məcburidir. Boş buraxılan uşaq qiyməti əlavə edilmir, körpə qiyməti boşdursa pulsuz sayılır.'}</p>
            {errors.prices && <p role="alert" className="type-caption mb-3 text-danger">{errors.prices}</p>}
            <div className="grid gap-5 sm:grid-cols-3">
              {perPackage ? money('pkg', 'Paket', true) : <>{money('adult', 'Böyük', true)}{money('child', 'Uşaq')}{money('infant', 'Körpə')}</>}
            </div>
            {!perPackage && tour.rooms.length > 0 && (
              <div className="mt-6">
                <h4 className="type-label mb-2 text-fg">Otaq növünə görə fərqli qiymət</h4>
                <p className="type-caption mb-3 text-muted">Doldurulmayan otaq üçün ümumi qiymət tətbiq olunur.</p>
                <div className="flex flex-col gap-3">
                  {tour.rooms.map((r) => (
                    <div key={r.id} className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_1fr]">
                      <p className="type-p-body font-semibold text-fg sm:pb-3">{r.name}</p>
                      <Field label={`Böyük, ${cur}`}><Input type="number" min={0} step="0.01" value={prices.rooms[r.id]?.adult ?? ''} onChange={(e) => setPrices({ ...prices, rooms: { ...prices.rooms, [r.id]: { adult: e.target.value, child: prices.rooms[r.id]?.child ?? '' } } })} /></Field>
                      <Field label={`Uşaq, ${cur}`}><Input type="number" min={0} step="0.01" value={prices.rooms[r.id]?.child ?? ''} onChange={(e) => setPrices({ ...prices, rooms: { ...prices.rooms, [r.id]: { adult: prices.rooms[r.id]?.adult ?? '', child: e.target.value } } })} /></Field>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <Field label="Qeyd" helper="Müştəriyə göstərilmir"><Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} /></Field>
        </FormStack>
      </form>
    </Drawer>
  );
}

export function DepartureList({ tour, onChange, locked }: { tour: TourEditor; onChange: (t: TourEditor) => void; locked: boolean }) {
  const toast = useToast();
  const [editing, setEditing] = useState<DepartureView | 'new' | null>(null);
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
    { key: 'actions', header: <span className="sr-only">Əməliyyatlar</span>, align: 'right', width: '104px', cell: (d) => !locked && (
      <div className="flex justify-end gap-1"><IconButton label="Redaktə et" onClick={() => setEditing(d)}><Pencil size={18} /></IconButton><IconButton label="Sil" onClick={() => setRemoving(d)}><Trash2 size={18} /></IconButton></div>
    ) },
  ];
  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="type-p-card text-fg">Tarixlər <span className="num font-normal text-muted">({tour.departures.length})</span></h3>
        {!locked && <Button size="sm" variant="secondary" iconStart={<CalendarPlus size={16} />} onClick={() => setEditing('new')}>Tarix əlavə et</Button>}
      </div>
      <DataTable caption="Tarixlər" columns={columns} rows={tour.departures} rowKey={(d) => d.id}
        emptyState={<div className="flex flex-wrap items-center justify-between gap-3 p-5"><p className="type-p-body text-fg-2">Rezervasiya üçün ən azı bir gələcək tarix və qiymət lazımdır.</p>{!locked && <Button iconStart={<CalendarPlus size={18} />} onClick={() => setEditing('new')}>Tarix əlavə et</Button>}</div>} />
      {editing !== null && <DepartureDrawer key={editing === 'new' ? 'new' : editing.id} tour={tour} editing={editing} onClose={() => setEditing(null)} onSaved={onChange} />}
      <ConfirmDialog open={removing !== null} onClose={() => setRemoving(null)} destructive title="Tarixi sil" description={removing ? `${formatDate(removing.departureDate)} tarixi silinəcək. Rezervasiyası olan tarix silinmir, onu bağlaya bilərsiniz.` : undefined} confirmLabel="Sil" loading={remove.isPending} onConfirm={() => removing && remove.mutate(removing.id)} />
    </div>
  );
}
