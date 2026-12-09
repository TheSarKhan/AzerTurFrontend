import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, Checkbox, Combobox, DatePicker, EmptyState, Field, IconButton, Input, PageHeader, Select, Skeleton, Textarea, formatDate, formatMoney, useDebounced, useToast } from '@aztrip/ui';
import type { CustomerRow, Page, QuotationInput, QuotationView } from '@aztrip/api';
import { errorMessage, isApiError } from '@aztrip/api';
import { Copy, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { api, B } from '../../lib/api';
import { fieldErrors } from '../../lib/form';
import { useCurrencies } from '../../lib/reference';
import { DurationPicker, ServiceChips, addDays, daysOf, durationText } from './OptionParts';

const MAX_OPTIONS = 6;

/** One service line. No price means it is simply included; with a price it adds to the total. */
interface ItemForm { key: number; description: string; quantity: string; unitPrice: string }
interface OptionForm {
  key: number;
  title: string;
  description: string;
  startDate: string | null;
  /** Length of the trip; the end date is start + days - 1, so dates and duration always agree. */
  days: number | null;
  travelers: string;
  recommended: boolean;
  items: ItemForm[];
}

let keySeq = 0;
const newKey = () => ++keySeq;
const emptyItem = (description = ''): ItemForm => ({ key: newKey(), description, quantity: '1', unitPrice: '' });
const emptyOption = (title = ''): OptionForm => ({ key: newKey(), title, description: '', startDate: null, days: null, travelers: '', recommended: false, items: [] });
const num = (v: string): number | null => (v.trim() === '' || Number.isNaN(Number(v)) ? null : Number(v));
const txt = (v: string): string | null => (v.trim() === '' ? null : v.trim());
const lineTotal = (i: ItemForm) => (num(i.unitPrice) ?? 0) * Math.max(0, Math.floor(Number(i.quantity) || 0));
const optionTotal = (o: OptionForm) => o.items.filter((i) => i.description.trim()).reduce((a, i) => a + lineTotal(i), 0);
const isPriced = (i: ItemForm) => (num(i.unitPrice) ?? 0) > 0;
const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

function fromView(q: QuotationView): { options: OptionForm[] } {
  return {
    options: q.options.map((o) => ({
      key: newKey(), title: o.title, description: o.description ?? '', startDate: o.startDate, days: daysOf(o.startDate, o.endDate, o.duration), travelers: o.travelers === null ? '' : String(o.travelers), recommended: o.recommended,
      // included-only services come first, then the priced lines
      items: [...(o.inclusions ?? []).map((name) => emptyItem(name)), ...o.items.map((i) => ({ key: newKey(), description: i.description, quantity: String(i.quantity), unitPrice: i.unitPrice > 0 ? String(i.unitPrice) : '' }))],
    })),
  };
}

function EditorForm({ existing }: { existing?: QuotationView }) {
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const [params] = useSearchParams();
  const currencies = useCurrencies();
  const presetCustomer = params.get('customer');

  const [customerId, setCustomerId] = useState<string | null>(existing?.customerId ?? presetCustomer);
  const [custQuery, setCustQuery] = useState('');
  const [title, setTitle] = useState(existing?.title ?? '');
  const [currency, setCurrency] = useState(existing?.currency ?? 'AZN');
  const [validUntil, setValidUntil] = useState<string | null>(existing?.validUntil ?? null);
  const [options, setOptions] = useState<OptionForm[]>(existing ? fromView(existing).options : [emptyOption('Variant 1')]);
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [terms, setTerms] = useState(existing?.terms ?? '');
  const [focus, setFocus] = useState<{ key: number; field: 'name' | 'price' } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const dq = useDebounced(custQuery, 250);
  const today = new Date().toISOString().slice(0, 10);

  const customers = useQuery({ queryKey: ['customers', 'pick', dq], queryFn: () => api.get<Page<CustomerRow>>(`${B}/customers`, { q: dq, size: 20 }), enabled: !existing });
  const preset = useQuery({ queryKey: ['customers', presetCustomer], queryFn: () => api.get<CustomerRow>(`${B}/customers/${presetCustomer}`), enabled: !existing && Boolean(presetCustomer) });

  const setOption = (key: number, p: Partial<OptionForm>) => setOptions((os) => os.map((o) => (o.key === key ? { ...o, ...p } : o)));
  const setItem = (key: number, itemKey: number, p: Partial<ItemForm>) => setOptions((os) => os.map((o) => (o.key === key ? { ...o, items: o.items.map((i) => (i.key === itemKey ? { ...i, ...p } : i)) } : o)));
  const hasService = (o: OptionForm, name: string) => o.items.some((i) => sameName(i.description, name));
  /** Tap a service: it appears as a line and the cursor goes to its price. Tap again: the line goes. */
  function toggleService(key: number, name: string) {
    const opt = options.find((o) => o.key === key);
    if (!opt) return;
    if (hasService(opt, name)) return setOption(key, { items: opt.items.filter((i) => !sameName(i.description, name)) });
    const line = emptyItem(name);
    setFocus({ key: line.key, field: 'price' });
    setOption(key, { items: [...opt.items, line] });
  }
  function addLine(key: number) {
    const opt = options.find((o) => o.key === key);
    if (!opt) return;
    const line = emptyItem();
    setFocus({ key: line.key, field: 'name' });
    setOption(key, { items: [...opt.items, line] });
  }
  const markRecommended = (key: number, on: boolean) => setOptions((os) => os.map((o) => ({ ...o, recommended: o.key === key ? on : false })));

  const save = useMutation({
    mutationFn: () => {
      const body: QuotationInput = {
        title: title.trim(),
        customerId: existing ? existing.customerId : customerId,
        leadId: existing?.leadId ?? null,
        currency,
        notes: txt(notes),
        terms: txt(terms),
        validUntil,
        options: options.map((o) => ({
          title: o.title.trim(),
          description: txt(o.description),
          duration: durationText(o.days),
          tourId: null,
          startDate: o.startDate,
          endDate: o.startDate && o.days ? addDays(o.startDate, o.days - 1) : null,
          travelers: num(o.travelers),
          recommended: o.recommended,
          // services without a price are "included"; priced ones make up the total
          inclusions: o.items.filter((i) => i.description.trim() && !isPriced(i)).map((i) => i.description.trim()),
          items: o.items.filter((i) => i.description.trim() && isPriced(i)).map((i) => ({ description: i.description.trim(), quantity: Math.max(1, Math.floor(Number(i.quantity) || 1)), unitPrice: num(i.unitPrice) ?? 0 })),
        })),
      };
      return existing ? api.put<QuotationView>(`${B}/quotations/${existing.id}`, body) : api.post<QuotationView>(`${B}/quotations`, body);
    },
    onSuccess: (q) => {
      void qc.invalidateQueries({ queryKey: ['quotations'] });
      qc.setQueryData(['quotations', q.id], q);
      toast.show({ tone: 'success', title: existing ? 'Dəyişikliklər saxlanıldı' : `Təklif ${q.code} yaradıldı` });
      nav(`/quotations/${q.id}`, { replace: true });
    },
    onError: (e) => { setErrors(fieldErrors(e)); setError(errorMessage(e)); },
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    const local: Record<string, string> = {};
    if (!existing && !customerId) local.customerId = 'Müştəri seçin';
    if (!title.trim()) local.title = 'Təklifin adı tələb olunur';
    options.forEach((o, i) => {
      if (!o.title.trim()) local[`o${i}.title`] = 'Variantın adı tələb olunur';
      if (o.items.some((x) => !x.description.trim() && isPriced(x))) local[`o${i}.items`] = 'Qiyməti yazılan xidmətin adı da olmalıdır';
      else if (!o.items.some((x) => x.description.trim() && isPriced(x))) local[`o${i}.items`] = 'Ən azı bir xidmətin qiymətini yazın';
      else if (o.items.some((x) => (num(x.unitPrice) ?? 0) < 0)) local[`o${i}.items`] = 'Qiymət mənfi ola bilməz';
      const t = num(o.travelers);
      if (o.travelers.trim() !== '' && (t === null || t < 1 || t > 500 || !Number.isInteger(t))) local[`o${i}.travelers`] = '1 ilə 500 arası olmalıdır';
    });
    setErrors(local);
    setError(null);
    if (Object.keys(local).length === 0) save.mutate();
    else document.getElementById('quotation-form')?.querySelector('[role="alert"]')?.scrollIntoView({ block: 'center' });
  }

  const customerOptions = [
    ...(preset.data && !(customers.data?.items ?? []).some((c) => c.id === preset.data.id) ? [preset.data] : []),
    ...(customers.data?.items ?? []),
  ].map((c) => ({ value: c.id, label: c.fullName, description: c.phone ?? undefined }));

  return (
    <div className="mx-auto w-full max-w-[1040px]">
      <PageHeader
        title={existing ? `Təklifi redaktə et: ${existing.code}` : 'Yeni təklif'}
        description="Müştəri üçün variantlar və qiymətlər. Saxladıqdan sonra PDF yarana, link və WhatsApp ilə göndərilə bilər."
        breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Təkliflər', to: '/quotations' }, { label: existing ? existing.code : 'Yeni təklif' }]}
      />
      <form id="quotation-form" onSubmit={submit} noValidate className="flex flex-col gap-6">
        {error && !Object.keys(errors).length && <Alert tone="danger">{error}</Alert>}

        <Card>
          <h2 className="type-p-section mb-4 text-fg">Ümumi məlumat</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {existing ? (
              <Field label="Müştəri" helper="Müştərini dəyişmək üçün yeni təklif yaradın"><Input value={existing.customerName} disabled readOnly /></Field>
            ) : (
              <Field label="Müştəri" error={errors.customerId} required>
                <Combobox value={customerId} onChange={setCustomerId} onSearch={setCustQuery} loading={customers.isFetching} searchPlaceholder="Ad və ya telefon" emptyText="Müştəri tapılmadı" placeholder="Müştəri seçin" options={customerOptions} />
              </Field>
            )}
            <Field label="Təklifin adı" error={errors.title} required><Input value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} placeholder="Məsələn, Qəbələ və Şəki turu, 4 nəfər" /></Field>
            <Field label="Valyuta" required>
              <Select value={currency} onChange={(e) => setCurrency(e.target.value)}>
                {(currencies.data ?? [{ code: 'AZN', name: 'AZN', symbol: '₼' }]).map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}
              </Select>
            </Field>
            <Field label="Etibarlıdır (tarixədək)" error={errors.validUntil} helper="Boş buraxsanız göndərilmə gündən 7 gün olur"><DatePicker value={validUntil} min={today} onChange={setValidUntil} /></Field>
          </div>
        </Card>

        {options.map((o, oi) => {
          const total = optionTotal(o);
          return (
            <Card key={o.key}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="type-p-section text-fg">Variant {oi + 1}</h2>
                <div className="flex items-center gap-1">
                  <Checkbox label="Tövsiyə olunur" checked={o.recommended} onChange={(e) => markRecommended(o.key, e.target.checked)} />
                  <IconButton label="Variantı kopyala" disabled={options.length >= MAX_OPTIONS} onClick={() => setOptions((os) => [...os.slice(0, oi + 1), { ...o, key: newKey(), title: `${o.title} (kopya)`, recommended: false, items: o.items.map((i) => ({ ...i, key: newKey() })) }, ...os.slice(oi + 1)])}><Copy size={16} /></IconButton>
                  <IconButton label="Variantı sil" disabled={options.length === 1} onClick={() => setOptions((os) => os.filter((x) => x.key !== o.key))}><Trash2 size={16} /></IconButton>
                </div>
              </div>
              <div className="grid gap-5">
                <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_140px]">
                  <Field label="Variantın adı" error={errors[`o${oi}.title`]} required><Input value={o.title} maxLength={200} onChange={(e) => setOption(o.key, { title: e.target.value })} placeholder="Məsələn, Ekonom, Standart, Premium" /></Field>
                  <Field label="Nəfər sayı" error={errors[`o${oi}.travelers`]}><Input type="number" min={1} max={500} value={o.travelers} onChange={(e) => setOption(o.key, { travelers: e.target.value })} /></Field>
                </div>
                <div className="grid gap-4 sm:grid-cols-[minmax(0,260px)_minmax(0,1fr)]">
                  <Field label="Başlanğıc tarixi"><DatePicker value={o.startDate} min={today} onChange={(v) => setOption(o.key, { startDate: v })} /></Field>
                  <div>
                    <p className="type-label mb-1.5 text-fg">Müddət</p>
                    <DurationPicker days={o.days} onChange={(d) => setOption(o.key, { days: d })} endLabel={o.startDate && o.days && o.days > 1 ? formatDate(addDays(o.startDate, o.days - 1)) : null} />
                  </div>
                </div>
                <div>
                  <p className="type-label mb-1 text-fg">Xidmətlər və qiymət <span className="text-danger">*</span></p>
                  <p className="type-caption mb-3 text-muted">Xidmətə toxunun, aşağıda sətir kimi əlavə olunsun. Qiymət yazsanız cəmə əlavə olur, yazmasanız “daxildir” kimi göstərilir.</p>
                  <ServiceChips has={(n) => hasService(o, n)} onToggle={(n) => toggleService(o.key, n)} />

                  {o.items.length > 0 && (
                    <div className="mt-4">
                      <div className="hidden grid-cols-[minmax(0,1fr)_84px_120px_120px_40px] gap-2 px-1 pb-1 text-xs font-medium text-muted md:grid">
                        <span>Xidmət</span><span>Say</span><span>Vahid qiymət</span><span className="text-right">Məbləğ</span><span />
                      </div>
                      <ul className="flex flex-col gap-3 md:gap-2">
                        {o.items.map((it) => (
                          <li key={it.key} className="grid grid-cols-[1fr_1fr_40px] items-center gap-2 md:grid-cols-[minmax(0,1fr)_84px_120px_120px_40px]">
                            <Input className="col-span-3 md:col-span-1" aria-label="Xidmətin adı" autoFocus={focus?.key === it.key && focus.field === 'name'} value={it.description} maxLength={250} onChange={(e) => setItem(o.key, it.key, { description: e.target.value })} placeholder="Xidmətin adı" />
                            <Input aria-label="Say" type="number" min={1} max={1000} value={it.quantity} onChange={(e) => setItem(o.key, it.key, { quantity: e.target.value })} />
                            <Input aria-label="Vahid qiymət" type="number" min={0} step="0.01" autoFocus={focus?.key === it.key && focus.field === 'price'} value={it.unitPrice} onChange={(e) => setItem(o.key, it.key, { unitPrice: e.target.value })} placeholder="Daxildir" />
                            <span className={`num hidden text-right text-sm md:block ${isPriced(it) ? 'font-medium text-fg' : 'text-muted'}`}>{it.description.trim() ? (isPriced(it) ? formatMoney(lineTotal(it), currency) : 'Daxildir') : ''}</span>
                            <IconButton label="Xidməti sil" onClick={() => setOption(o.key, { items: o.items.filter((x) => x.key !== it.key) })}><Trash2 size={16} /></IconButton>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {errors[`o${oi}.items`] && <p role="alert" className="type-caption mt-2 text-danger">{errors[`o${oi}.items`]}</p>}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <Button variant="tertiary" size="sm" iconStart={<Plus size={16} />} onClick={() => addLine(o.key)}>Başqa xidmət əlavə et</Button>
                    <p className="text-sm text-fg-2">Variantın cəmi: <strong className="num text-base text-fg">{formatMoney(total, currency)}</strong></p>
                  </div>
                </div>
                <Field label="Əlavə qeyd" helper="İstəyə görə. PDF-də variantın başlığında görünür"><Textarea rows={2} maxLength={5000} value={o.description} onChange={(e) => setOption(o.key, { description: e.target.value })} placeholder="Məsələn, otel mərkəzdədir, səhər 09:00-da yola çıxırıq" /></Field>
              </div>
            </Card>
          );
        })}

        <div>
          <Button variant="secondary" iconStart={<Plus size={18} />} disabled={options.length >= MAX_OPTIONS} onClick={() => setOptions((os) => [...os, emptyOption(`Variant ${os.length + 1}`)])}>Variant əlavə et</Button>
          {options.length >= MAX_OPTIONS && <span className="type-caption ml-3 text-muted">Ən çox {MAX_OPTIONS} variant ola bilər</span>}
        </div>

        <Card>
          <h2 className="type-p-section mb-4 text-fg">Qeydlər və şərtlər</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Qeydlər" helper="Müştəriyə PDF-də göstərilir"><Textarea rows={5} maxLength={5000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Məsələn, qiymətlər 4 nəfər üçündür." /></Field>
            <Field label="Şərtlər" helper="Ödəniş, ləğv və s. şərtlər"><Textarea rows={5} maxLength={5000} value={terms} onChange={(e) => setTerms(e.target.value)} placeholder="Məsələn, 50% öncədən ödəniş tələb olunur." /></Field>
          </div>
        </Card>

        <div className="sticky bottom-0 z-10 -mx-1 flex flex-wrap items-center justify-end gap-3 border-t border-line bg-page-alt/95 px-1 py-4 backdrop-blur">
          {Object.keys(errors).length > 0 && <span role="alert" className="mr-auto text-sm text-danger">Qırmızı ilə işarələnmiş sahələri düzəldin</span>}
          <Button variant="secondary" onClick={() => nav(existing ? `/quotations/${existing.id}` : '/quotations')}>Ləğv et</Button>
          <Button type="submit" loading={save.isPending}>{existing ? 'Saxla' : 'Təklifi yarat'}</Button>
        </div>
      </form>
    </div>
  );
}

export function QuotationEditorPage() {
  const { id } = useParams();
  const q = useQuery({ queryKey: ['quotations', id], queryFn: () => api.get<QuotationView>(`${B}/quotations/${id}`), enabled: Boolean(id), staleTime: 0 });
  if (!id) return <EditorForm />;
  if (q.isLoading) return <div className="mx-auto max-w-[1040px]"><Skeleton className="mb-6 h-12 w-1/2" /><Skeleton className="h-64 w-full" /></div>;
  if (q.isError || !q.data) {
    const nf = isApiError(q.error) && q.error.isNotFound;
    return <EmptyState kind={nf ? 'search' : 'error'} title={nf ? 'Təklif tapılmadı' : undefined} description={nf ? 'Bu təklif silinib və ya sizin şirkətə aid deyil.' : errorMessage(q.error)} action={<Button variant="secondary" onClick={() => void q.refetch()}>Yenidən yüklə</Button>} />;
  }
  if (q.data.status !== 'DRAFT') {
    return <EmptyState kind="empty" title="Göndərilmiş təklif redaktə edilmir" description="Dəyişiklik üçün əvvəlcə təklifi geri çəkin, ya da onun kopyasını yaradın." action={<Button variant="secondary" onClick={() => window.history.back()}>Geri</Button>} />;
  }
  return <EditorForm key={q.data.id} existing={q.data} />;
}
