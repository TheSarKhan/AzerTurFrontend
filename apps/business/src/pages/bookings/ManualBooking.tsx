import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Combobox, DatePicker, Drawer, Field, FormStack, IconButton, Input, SegmentedControl, Select, Textarea, formatDate, formatMoney, useDebounced, useToast } from '@aztrip/ui';
import type { BookingDetail, Page, Quote, TourEditor, TourRow } from '@aztrip/api';
import { errorMessage } from '@aztrip/api';
import { Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { api, B, P } from '../../lib/api';
import { fieldErrors } from '../../lib/form';
import { bookingSources } from '../../lib/labels';
import { phoneIssue } from '../../lib/phone';
import { useCurrencies } from '../../lib/reference';
import { EmailField } from '../../components/EmailField';
import { emailIssue } from '../../lib/email';

interface CustomerPick { id: string; fullName: string; phone: string | null }
type Item = { description: string; quantity: string; unitPrice: string };

const MANUAL = bookingSources.filter(([v]) => ['PHONE', 'INSTAGRAM', 'WHATSAPP', 'OFFICE', 'OTHER'].includes(v));
const int = (v: string, min = 0) => Math.max(min, Math.floor(Number(v) || 0));
const num = (v: string): number | null => (v.trim() === '' || Number.isNaN(Number(v)) ? null : Number(v));

function Form({ open, onClose, onCreated, customerId: presetId }: { open: boolean; onClose: () => void; onCreated: (id: string) => void; customerId?: string | null }) {
  const { can } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();
  const currencies = useCurrencies();
  const canPickCustomer = can('customers.view');
  const [source, setSource] = useState('PHONE');
  const [custMode, setCustMode] = useState<'existing' | 'new'>(canPickCustomer ? 'existing' : 'new');
  const preset = useQuery({ queryKey: ['customers', presetId], queryFn: () => api.get<CustomerPick>(`${B}/customers/${presetId}`), enabled: Boolean(presetId) && canPickCustomer });
  const [custQuery, setCustQuery] = useState('');
  const [customerId, setCustomerId] = useState<string | null>(canPickCustomer ? presetId ?? null : null);
  const [contact, setContact] = useState({ name: '', phone: '', email: '' });
  const [focusNew, setFocusNew] = useState<'name' | 'phone' | null>(null);
  const [mode, setMode] = useState<'catalog' | 'custom'>('catalog');
  const [tourId, setTourId] = useState('');
  const [departureId, setDepartureId] = useState('');
  const [wantedDate, setWantedDate] = useState<string | null>(null);
  const [roomId, setRoomId] = useState('');
  const [pax, setPax] = useState({ adults: '2', children: '0', infants: '0', packages: '1' });
  const [custom, setCustom] = useState({ title: '', date: null as string | null, endDate: null as string | null, currency: 'AZN' });
  const [items, setItems] = useState<Item[]>([{ description: '', quantity: '1', unitPrice: '' }]);
  const [discount, setDiscount] = useState('');
  const [initialStatus, setInitialStatus] = useState<'CONFIRMED' | 'NEW'>('CONFIRMED');
  const [customerNote, setCustomerNote] = useState('');
  const [internalNote, setInternalNote] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const dq = useDebounced(custQuery, 250);
  const today = new Date().toISOString().slice(0, 10);

  const customers = useQuery({ queryKey: ['customers', 'pick', dq], queryFn: () => api.get<Page<CustomerPick>>(`${B}/customers`, { q: dq, size: 20 }), enabled: open && canPickCustomer && custMode === 'existing' });
  const tours = useQuery({ queryKey: ['tours', 'published'], queryFn: () => api.get<Page<TourRow>>(`${B}/tours`, { status: 'PUBLISHED', size: 100 }), enabled: open && mode === 'catalog' });
  const tour = useQuery({ queryKey: ['tour', tourId], queryFn: () => api.get<TourEditor>(`${B}/tours/${tourId}`), enabled: open && mode === 'catalog' && Boolean(tourId), staleTime: 0 });
  const t = tour.data;
  const slug = tours.data?.items.find((x) => x.id === tourId)?.slug;
  const perPackage = t?.base.priceMode === 'PER_PACKAGE';
  const departures = (t?.departures ?? []).filter((d) => d.status === 'OPEN' && (d.departureDate === null || (d.departureDate >= today && d.available > 0))).sort((a, b) => (a.departureDate ?? '').localeCompare(b.departureDate ?? ''));
  const standing = departures.find((d) => d.id === departureId)?.departureDate === null;
  const adults = int(pax.adults), children = int(pax.children), infants = int(pax.infants), packages = int(pax.packages, 1);
  const seatCount = perPackage ? 0 : adults + children;
  const quoteReady = mode === 'catalog' && Boolean(slug && departureId) && (perPackage ? packages > 0 : adults + children + infants > 0);
  const quote = useQuery({
    queryKey: ['quote', slug, departureId, roomId, adults, children, infants, packages, perPackage],
    queryFn: () => api.post<Quote>(`${P}/tours/${slug}/quote`, { departureId, roomOptionId: roomId || null, adults: perPackage ? 0 : adults, children: perPackage ? 0 : children, infants: perPackage ? 0 : infants, packages: perPackage ? packages : null }),
    enabled: open && quoteReady,
    retry: false,
  });

  const extra = num(discount) ?? 0;
  const customSubtotal = items.reduce((a, i) => a + (num(i.unitPrice) ?? 0) * int(i.quantity, 0), 0);
  const currency = mode === 'catalog' ? (quote.data?.currency ?? t?.base.currency ?? 'AZN') : custom.currency;
  const total = mode === 'catalog' ? (quote.data ? Math.max(0, quote.data.total - extra) : null) : Math.max(0, customSubtotal - extra);

  const create = useMutation({
    mutationFn: () => {
      const body: Record<string, unknown> = {
        source,
        ...(custMode === 'existing' ? { customerId } : { contact: { name: contact.name.trim(), phone: contact.phone.trim(), email: contact.email.trim() || null } }),
        discount: num(discount),
        initialStatus,
        customerNote: customerNote.trim() || null,
        internalNote: internalNote.trim() || null,
      };
      if (mode === 'catalog') Object.assign(body, { tourId, departureId, serviceDate: standing ? wantedDate : undefined, roomOptionId: roomId || null, adults: perPackage ? 0 : adults, children: perPackage ? 0 : children, infants: perPackage ? 0 : infants, packages: perPackage ? packages : null });
      else Object.assign(body, { serviceTitle: custom.title.trim(), serviceDate: custom.date, serviceEndDate: custom.endDate, currency: custom.currency, items: items.filter((i) => i.description.trim()).map((i) => ({ description: i.description.trim(), quantity: int(i.quantity, 1), unitPrice: num(i.unitPrice) ?? 0 })) });
      return api.post<BookingDetail>(`${B}/bookings`, body);
    },
    onSuccess: (b) => {
      void qc.invalidateQueries({ queryKey: ['bookings'] });
      void qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast.show({ tone: 'success', title: `Rezervasiya ${b.code} yaradıldı` });
      onClose();
      onCreated(b.id);
    },
    onError: (e) => { setErrors(fieldErrors(e)); setError(errorMessage(e)); },
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    const local: Record<string, string> = {};
    if (custMode === 'existing' && !customerId) local.customerId = 'Müştəri seçin';
    if (custMode === 'new') { if (!contact.name.trim()) local.name = 'Ad tələb olunur'; if (!contact.phone.trim()) local.phone = 'Telefon tələb olunur'; else if (phoneIssue(contact.phone)) local.phone = phoneIssue(contact.phone)!; const badEmail = emailIssue(contact.email); if (badEmail) local['contact.email'] = badEmail; }
    if (mode === 'catalog') { if (!tourId) local.tourId = 'Xidmət seçin'; else if (!departureId) local.departureId = 'Tarix seçin'; }
    else {
      if (!custom.title.trim()) local.title = 'Xidmətin adı tələb olunur';
      if (!items.some((i) => i.description.trim() && num(i.unitPrice) !== null)) local.items = 'Ən azı bir sətir və qiymət əlavə edin';
    }
    setErrors(local);
    setError(null);
    if (Object.keys(local).length === 0) create.mutate();
  }

  /** "Add new customer" inside the search: switch to the new-customer fields, carrying over what was typed. */
  function addCustomer(typed: string) {
    const isPhone = /^[+\d\s()-]+$/.test(typed) && /\d/.test(typed);
    setContact({ name: isPhone ? '' : typed, phone: isPhone ? typed : '', email: '' });
    setCustomerId(null);
    setErrors({});
    setFocusNew(isPhone || !typed ? 'name' : 'phone');
    setCustMode('new');
  }

  const setItem = (i: number, p: Partial<Item>) => setItems(items.map((x, j) => (j === i ? { ...x, ...p } : x)));

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Yeni rezervasiya"
      width={720}
      footer={
        <>
          <span className="mr-auto self-center text-sm text-fg-2">{total !== null ? <>Cəmi: <strong className="num text-fg">{formatMoney(total, currency)}</strong></> : 'Cəmi: qiymət hesablanır'}</span>
          <Button variant="secondary" onClick={onClose}>Ləğv et</Button>
          <Button type="submit" form="manual-booking" loading={create.isPending}>Yarat</Button>
        </>
      }
    >
      <form id="manual-booking" onSubmit={submit} noValidate>
        <FormStack>
          {error && !Object.keys(errors).length && <Alert tone="danger">{error}</Alert>}

          <section className="grid gap-4">
            <h3 className="type-p-card text-fg">Müştəri</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Mənbə" required><Select value={source} onChange={(e) => setSource(e.target.value)}>{MANUAL.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
              {canPickCustomer && (
                <div>
                  <p className="type-label mb-1.5 text-fg">Müştəri növü</p>
                  <SegmentedControl label="Müştəri növü" value={custMode} onChange={(v) => setCustMode(v)} options={[{ value: 'existing', label: 'Mövcud' }, { value: 'new', label: 'Yeni' }]} />
                </div>
              )}
            </div>
            {custMode === 'existing' ? (
              <Field label="Müştəri" error={errors.customerId ?? errors.contact} required>
                <Combobox value={customerId} onChange={setCustomerId} onSearch={setCustQuery} loading={customers.isFetching} searchPlaceholder="Ad və ya telefon" emptyText="Müştəri tapılmadı" placeholder="Müştəri seçin"
                  onCreate={addCustomer} createLabel={(typed) => (typed ? `“${typed}” ilə yeni müştəri yarat` : 'Yeni müştəri yarat')}
                  options={[...(preset.data && !(customers.data?.items ?? []).some((c) => c.id === preset.data.id) ? [{ id: preset.data.id, fullName: preset.data.fullName, phone: preset.data.phone }] : []), ...(customers.data?.items ?? [])].map((c) => ({ value: c.id, label: c.fullName, description: c.phone ?? undefined }))} />
              </Field>
            ) : (
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Ad və soyad" error={errors.name ?? errors['contact.name']} required><Input autoFocus={focusNew === 'name'} value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} /></Field>
                <Field label="Telefon" error={errors.phone ?? errors['contact.phone']} required><Input type="tel" autoFocus={focusNew === 'phone'} value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} placeholder="+994 50 123 45 67" /></Field>
                <EmailField value={contact.email} onChange={(v) => setContact({ ...contact, email: v })} error={errors['contact.email']} />
              </div>
            )}
          </section>

          <section className="grid gap-4 border-t border-line pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="type-p-card text-fg">Xidmət</h3>
              <SegmentedControl label="Xidmət növü" value={mode} onChange={(v) => setMode(v)} options={[{ value: 'catalog', label: 'Mənim xidmətlərimdən' }, { value: 'custom', label: 'Xüsusi xidmət' }]} />
            </div>

            {mode === 'catalog' ? (
              <>
                <Field label="Xidmət" error={errors.tourId} required helper={tours.data && tours.data.items.length === 0 ? 'Yayımda xidmətiniz yoxdur. Xüsusi xidmət seçin.' : undefined}>
                  <Select value={tourId} onChange={(e) => { setTourId(e.target.value); setDepartureId(''); setRoomId(''); }}>
                    <option value="">Seçin</option>
                    {tours.data?.items.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
                  </Select>
                </Field>
                {tourId && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Yola düşmə tarixi" error={errors.departureId} required helper={t && departures.length === 0 ? 'Boş yerli açıq tarix yoxdur' : undefined}>
                      <Select value={departureId} disabled={!t} onChange={(e) => setDepartureId(e.target.value)}>
                        <option value="">{t ? 'Seçin' : 'Yüklənir…'}</option>
                        {departures.map((d) => <option key={d.id} value={d.id}>{d.departureDate ? `${formatDate(d.departureDate)}, ${d.available} boş yer` : 'Tarixsiz (müştərinin istədiyi gün)'}</option>)}
                      </Select>
                    </Field>
                    {standing && <Field label="İstənilən tarix" helper="Könüllü, sonra razılaşdırıla bilər"><DatePicker value={wantedDate} min={today} onChange={setWantedDate} label="İstənilən tarix" /></Field>}
                    {t && t.rooms.length > 0 && (
                      <Field label="Otaq növü"><Select value={roomId} onChange={(e) => setRoomId(e.target.value)}><option value="">Standart</option>{t.rooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select></Field>
                    )}
                  </div>
                )}
                {departureId && (
                  perPackage ? (
                    <Field label="Paket sayı"><Input type="number" min={1} max={50} value={pax.packages} onChange={(e) => setPax({ ...pax, packages: e.target.value })} /></Field>
                  ) : (
                    <div className="grid gap-4 sm:grid-cols-3">
                      <Field label="Böyük"><Input type="number" min={0} max={50} value={pax.adults} onChange={(e) => setPax({ ...pax, adults: e.target.value })} /></Field>
                      <Field label="Uşaq" helper="2–11 yaş"><Input type="number" min={0} max={50} value={pax.children} onChange={(e) => setPax({ ...pax, children: e.target.value })} /></Field>
                      <Field label="Körpə" helper="0–1 yaş, yer tutmur"><Input type="number" min={0} max={50} value={pax.infants} onChange={(e) => setPax({ ...pax, infants: e.target.value })} /></Field>
                    </div>
                  )
                )}
                {quote.isError && <Alert tone="warning">{errorMessage(quote.error)}</Alert>}
                {quote.data && (
                  <div className="rounded-card border border-line bg-page-alt/60 p-4">
                    <ul className="flex flex-col gap-1.5 text-sm">
                      {quote.data.lines.map((l, i) => <li key={i} className="flex justify-between gap-3"><span className="text-fg-2">{l.description} × {l.quantity}</span><span className="num font-medium text-fg">{formatMoney(l.total, quote.data.currency)}</span></li>)}
                    </ul>
                    <p className="type-caption mt-2 text-muted">{quote.data.seats} yer, ümumi boş yer: {quote.data.available}{seatCount > quote.data.available ? '. Seçilən say boş yerdən çoxdur' : ''}</p>
                  </div>
                )}
              </>
            ) : (
              <>
                <Field label="Xidmətin adı" error={errors.title ?? errors.serviceTitle} required><Input value={custom.title} onChange={(e) => setCustom({ ...custom, title: e.target.value })} placeholder="Məsələn, Dubay aviabilet və otel" /></Field>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label="Başlanğıc tarixi"><DatePicker value={custom.date} onChange={(v) => setCustom({ ...custom, date: v })} /></Field>
                  <Field label="Bitmə tarixi"><DatePicker value={custom.endDate} min={custom.date ?? undefined} onChange={(v) => setCustom({ ...custom, endDate: v })} /></Field>
                  <Field label="Valyuta"><Select value={custom.currency} onChange={(e) => setCustom({ ...custom, currency: e.target.value })}>{(currencies.data ?? [{ code: 'AZN', name: 'AZN', symbol: '₼' }]).map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}</Select></Field>
                </div>
                <div>
                  <p className="type-label mb-1.5 text-fg">Sətirlər <span className="text-danger">*</span></p>
                  <ul className="flex flex-col gap-3">
                    {items.map((it, i) => (
                      <li key={i} className="grid grid-cols-[minmax(0,1fr)_72px_110px_40px] items-center gap-2">
                        <Input aria-label="Təsvir" value={it.description} onChange={(e) => setItem(i, { description: e.target.value })} placeholder="Təsvir" />
                        <Input aria-label="Say" type="number" min={1} value={it.quantity} onChange={(e) => setItem(i, { quantity: e.target.value })} />
                        <Input aria-label="Qiymət" type="number" min={0} step="0.01" value={it.unitPrice} onChange={(e) => setItem(i, { unitPrice: e.target.value })} placeholder="Qiymət" />
                        <IconButton label="Sətri sil" disabled={items.length === 1} onClick={() => setItems(items.filter((_, j) => j !== i))}><Trash2 size={16} /></IconButton>
                      </li>
                    ))}
                  </ul>
                  {errors.items && <p role="alert" className="type-caption mt-1.5 text-danger">{errors.items}</p>}
                  <Button className="mt-3" variant="tertiary" size="sm" iconStart={<Plus size={16} />} onClick={() => setItems([...items, { description: '', quantity: '1', unitPrice: '' }])}>Sətir əlavə et</Button>
                </div>
              </>
            )}
          </section>

          <section className="grid gap-4 border-t border-line pt-5">
            <h3 className="type-p-card text-fg">Şərtlər və qeydlər</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={`Əlavə endirim, ${currency}`} error={errors.discount}><Input type="number" min={0} step="0.01" value={discount} onChange={(e) => setDiscount(e.target.value)} /></Field>
              <Field label="Başlanğıc status" helper={initialStatus === 'NEW' ? 'Yer təsdiqə qədər ayrılmır, cavab müddəti bitəndə sorğu bağlanır' : 'Rezervasiya dərhal təsdiqlənir'}>
                <Select value={initialStatus} onChange={(e) => setInitialStatus(e.target.value as 'CONFIRMED' | 'NEW')}><option value="CONFIRMED">Təsdiqlənib</option><option value="NEW">Yeni: təsdiq gözləyir</option></Select>
              </Field>
            </div>
            <Field label="Müştəri üçün qeyd" helper="Müştəriyə göstərilə bilər"><Textarea rows={2} maxLength={2000} value={customerNote} onChange={(e) => setCustomerNote(e.target.value)} /></Field>
            <Field label="Daxili qeyd" helper="Yalnız komandanız görür"><Textarea rows={2} maxLength={4000} value={internalNote} onChange={(e) => setInternalNote(e.target.value)} /></Field>
          </section>
        </FormStack>
      </form>
    </Drawer>
  );
}

/** Mounted fresh every time it opens, so each booking starts from an empty form. */
export function ManualBookingDrawer(props: { open: boolean; onClose: () => void; onCreated: (id: string) => void; customerId?: string | null }) {
  return props.open ? <Form {...props} /> : null;
}
