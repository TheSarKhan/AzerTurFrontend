import { useMutation, useQuery } from '@tanstack/react-query';
import { Alert, Button, Checkbox, DatePicker, Dialog, Field, FileDropzone, FormStack, IconButton, Input, Select, Textarea, formatMoney, useToast } from '@aztrip/ui';
import type { BookingDetail, BookingTraveler, Page, UploadedFile } from '@aztrip/api';
import { errorMessage } from '@aztrip/api';
import { Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { api, B } from '../../lib/api';
import { fieldErrors } from '../../lib/form';
import { bookingActionLabels, bookingDocKinds, paymentMethods } from '../../lib/labels';
import { EmailField } from '../../components/EmailField';
import { emailIssue } from '../../lib/email';
import { birthDateIssue, birthLimits } from '../../lib/birthDate';

type Done = (b: BookingDetail, message?: string) => void;
const num = (v: string): number | null => (v.trim() === '' || Number.isNaN(Number(v)) ? null : Number(v));
const noon = (d: string | null) => (d ? `${d}T12:00:00Z` : null);

/** Shared shell: a form dialog with a submit button wired to a mutation. */
function FormDialog({ title, description, onClose, formId, onSubmit, loading, submitLabel, destructive, disabled, children, error, size }: {
  title: string; description?: string; onClose: () => void; formId: string; onSubmit: (e: FormEvent) => void; loading: boolean; submitLabel: string; destructive?: boolean; disabled?: boolean; children: ReactNode; error: string | null; size?: 'sm' | 'md' | 'lg';
}) {
  return (
    <Dialog open onClose={onClose} title={title} description={description} size={size}
      footer={<><Button variant="secondary" onClick={onClose}>Ləğv et</Button><Button type="submit" form={formId} variant={destructive ? 'danger' : 'primary'} loading={loading} disabled={disabled}>{submitLabel}</Button></>}>
      <form id={formId} onSubmit={onSubmit} noValidate>
        <FormStack>
          {error && <Alert tone="danger">{error}</Alert>}
          {children}
        </FormStack>
      </form>
    </Dialog>
  );
}

function useSubmit<T>(fn: () => Promise<T>, onOk: (r: T) => void) {
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const m = useMutation({ mutationFn: fn, onSuccess: onOk, onError: (e) => { setError(errorMessage(e)); setErrors(fieldErrors(e)); } });
  const run = (e: FormEvent, valid: boolean) => { e.preventDefault(); setError(null); if (valid) m.mutate(); };
  return { m, error, errors, setErrors, run };
}

// ---- status actions ----
const doneMessage: Record<string, string> = { ACKNOWLEDGE: 'Rezervasiya baxışa götürüldü', CONFIRM: 'Rezervasiya təsdiqləndi', REJECT: 'Rezervasiya rədd edildi', CANCEL: 'Rezervasiya ləğv edildi', START: 'Səyahət başladı', COMPLETE: 'Rezervasiya tamamlandı' };
export function ActionDialog({ booking, action, onClose, onDone }: { booking: BookingDetail; action: string; onClose: () => void; onDone: Done }) {
  const meta = bookingActionLabels[action]!;
  const [reason, setReason] = useState('');
  const { m, error, run } = useSubmit(() => api.post<BookingDetail>(`${B}/bookings/${booking.id}/actions`, { action, reason: reason.trim() || null }), (b) => { onDone(b, doneMessage[action] ?? 'Hazırdır'); onClose(); });
  const holdNote = action === 'CONFIRM' && booking.holdExpiresAt ? 'Təsdiqdən sonra yer müştəriyə ayrılır.' : undefined;
  return (
    <FormDialog title={meta.confirmTitle} description={holdNote ?? (booking.serviceTitle + ', ' + booking.customerName)} onClose={onClose} formId="booking-action" onSubmit={(e) => run(e, !meta.needsReason || reason.trim().length > 0)} loading={m.isPending} submitLabel={meta.label} destructive={meta.destructive} error={error}>
      {meta.needsReason && <Field label="Səbəb" required helper="Müştəriyə bildiriş göndərilə bilər"><Textarea rows={3} maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} autoFocus /></Field>}
    </FormDialog>
  );
}

// ---- payments ----
export function PaymentDialog({ booking, onClose, onDone }: { booking: BookingDetail; onClose: () => void; onDone: Done }) {
  const [f, setF] = useState({ amount: booking.outstanding > 0 ? String(Math.round(booking.outstanding * 100) / 100) : '', method: 'CASH', date: null as string | null, reference: '', note: '' });
  const { m, error, errors, run } = useSubmit(
    () => api.post<BookingDetail>(`${B}/bookings/${booking.id}/payments`, { amount: num(f.amount), method: f.method, paidAt: noon(f.date), reference: f.reference.trim() || null, note: f.note.trim() || null }),
    (b) => { onDone(b, 'Ödəniş qeyd olundu'); onClose(); },
  );
  const amount = num(f.amount);
  return (
    <FormDialog title="Ödəniş qeyd et" description={`Qalıq: ${formatMoney(booking.outstanding, booking.currency)}`} onClose={onClose} formId="booking-payment" onSubmit={(e) => run(e, amount !== null && amount > 0)} loading={m.isPending} submitLabel="Qeyd et" error={error}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`Məbləğ, ${booking.currency}`} error={errors.amount} required><Input type="number" min={0.01} step="0.01" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} autoFocus /></Field>
        <Field label="Ödəniş üsulu" required><Select value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })}>{paymentMethods.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
        <Field label="Ödəniş tarixi" helper="Boş qalsa, indiki vaxt"><DatePicker value={f.date} max={new Date().toISOString().slice(0, 10)} onChange={(v) => setF({ ...f, date: v })} /></Field>
        <Field label="İstinad nömrəsi" helper="Çek, qəbz və ya köçürmə nömrəsi"><Input value={f.reference} maxLength={120} onChange={(e) => setF({ ...f, reference: e.target.value })} /></Field>
      </div>
      <Field label="Qeyd"><Input value={f.note} maxLength={500} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
    </FormDialog>
  );
}

export function VoidDialog({ booking, paymentId, onClose, onDone }: { booking: BookingDetail; paymentId: string; onClose: () => void; onDone: Done }) {
  const [reason, setReason] = useState('');
  const { m, error, run } = useSubmit(() => api.post<BookingDetail>(`${B}/bookings/${booking.id}/payments/${paymentId}/void`, { reason: reason.trim() }), (b) => { onDone(b, 'Ödəniş ləğv edildi'); onClose(); });
  return (
    <FormDialog title="Ödənişi ləğv et" description="Ləğv edilən ödəniş hesablamadan çıxarılır, amma tarixçədə qalır." onClose={onClose} formId="booking-void" onSubmit={(e) => run(e, reason.trim().length > 0)} loading={m.isPending} submitLabel="Ödənişi ləğv et" destructive error={error}>
      <Field label="Səbəb" required><Textarea rows={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} autoFocus /></Field>
    </FormDialog>
  );
}

export function RefundDialog({ booking, onClose, onDone }: { booking: BookingDetail; onClose: () => void; onDone: Done }) {
  const max = Math.max(0, booking.paid - booking.refunded);
  const [f, setF] = useState({ amount: max > 0 ? String(Math.round(max * 100) / 100) : '', reason: booking.cancelReason ?? '' });
  const { m, error, errors, run } = useSubmit(() => api.post<BookingDetail>(`${B}/bookings/${booking.id}/refunds`, { amount: num(f.amount), reason: f.reason.trim() }), (b) => { onDone(b, 'Qaytarma yaradıldı'); onClose(); });
  const amount = num(f.amount);
  return (
    <FormDialog title="Qaytarma yarat" description={`Qaytarıla bilən məbləğ: ${formatMoney(max, booking.currency)}. Pulu müştəriyə qaytardıqdan sonra qaytarmanı "tamamlandı" edin.`} onClose={onClose} formId="booking-refund" onSubmit={(e) => run(e, amount !== null && amount > 0 && amount <= max && f.reason.trim().length > 0)} loading={m.isPending} submitLabel="Yarat" error={error}>
      <Field label={`Məbləğ, ${booking.currency}`} error={errors.amount ?? (amount !== null && amount > max ? 'Ödənilmiş məbləğdən çox ola bilməz' : undefined)} required><Input type="number" min={0.01} max={max} step="0.01" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} autoFocus /></Field>
      <Field label="Səbəb" error={errors.reason} required><Textarea rows={3} maxLength={500} value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></Field>
    </FormDialog>
  );
}

export function CompleteRefundDialog({ booking, refundId, onClose, onDone }: { booking: BookingDetail; refundId: string; onClose: () => void; onDone: Done }) {
  const [f, setF] = useState({ method: 'BANK_TRANSFER', date: null as string | null });
  const { m, error, run } = useSubmit(() => api.post<BookingDetail>(`${B}/bookings/${booking.id}/refunds/${refundId}/complete`, { method: f.method, refundedAt: noon(f.date) }), (b) => { onDone(b, 'Qaytarma tamamlandı'); onClose(); });
  return (
    <FormDialog title="Qaytarma tamamlandı" description="Pul müştəriyə qaytarıldıqdan sonra təsdiq edin." onClose={onClose} formId="booking-refund-done" onSubmit={(e) => run(e, true)} loading={m.isPending} submitLabel="Təsdiq et" error={error}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Qaytarma üsulu" required><Select value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })}>{paymentMethods.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
        <Field label="Tarix" helper="Boş qalsa, indiki vaxt"><DatePicker value={f.date} max={new Date().toISOString().slice(0, 10)} onChange={(v) => setF({ ...f, date: v })} /></Field>
      </div>
    </FormDialog>
  );
}

// ---- travelers ----
type TravelerRow = { fullName: string; passengerType: string; birthDate: string | null; gender: string; citizenship: string; passportNumber: string; passportExpiry: string | null; lead: boolean };
const emptyTraveler = (lead = false): TravelerRow => ({ fullName: '', passengerType: 'ADULT', birthDate: null, gender: '', citizenship: '', passportNumber: '', passportExpiry: null, lead });

export function TravelersDialog({ booking, onClose, onDone }: { booking: BookingDetail; onClose: () => void; onDone: Done }) {
  // PUT replaces the whole list, so the stored passport numbers must be read back first or they would be wiped.
  const loaded = useQuery({
    queryKey: ['booking', booking.id, 'passports'],
    gcTime: 0,
    staleTime: 0,
    queryFn: async () => Promise.all(booking.travelers.map(async (t: BookingTraveler): Promise<TravelerRow> => ({
      fullName: t.fullName, passengerType: t.passengerType ?? 'ADULT', birthDate: t.birthDate, gender: t.gender ?? '', citizenship: t.citizenship ?? '', passportExpiry: t.passportExpiry, lead: t.lead,
      passportNumber: t.passportMasked ? (await api.get<{ passportNumber: string }>(`${B}/bookings/${booking.id}/travelers/${t.id}/passport`)).passportNumber : '',
    }))),
  });
  return loaded.isLoading ? (
    <Dialog open onClose={onClose} title="Səyahətçilər" size="lg"><p className="type-p-body text-fg-2">Məlumatlar yüklənir…</p></Dialog>
  ) : loaded.isError ? (
    <Dialog open onClose={onClose} title="Səyahətçilər" size="lg"><Alert tone="danger">{errorMessage(loaded.error)}</Alert></Dialog>
  ) : (
    <TravelersForm booking={booking} initial={loaded.data?.length ? loaded.data : [emptyTraveler(true)]} onClose={onClose} onDone={onDone} />
  );
}

function TravelersForm({ booking, initial, onClose, onDone }: { booking: BookingDetail; initial: TravelerRow[]; onClose: () => void; onDone: Done }) {
  const [rows, setRows] = useState(initial);
  const { m, error, run } = useSubmit(
    () => api.put<BookingDetail>(`${B}/bookings/${booking.id}/travelers`, rows.filter((r) => r.fullName.trim()).map((r) => ({
      fullName: r.fullName.trim(), passengerType: r.passengerType, birthDate: r.birthDate, gender: r.gender || null, citizenship: r.citizenship.trim() || null, passportNumber: r.passportNumber.trim() || null, passportExpiry: r.passportExpiry, lead: r.lead,
    }))),
    (b) => { onDone(b, 'Səyahətçilər saxlanıldı'); onClose(); },
  );
  const set = (i: number, p: Partial<TravelerRow>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...p } : r)));
  return (
    <FormDialog title="Səyahətçilər" description="Pasport nömrələri şifrələnmiş saxlanılır." onClose={onClose} formId="booking-travelers" onSubmit={(e) => run(e, rows.every((r) => !birthDateIssue(r.birthDate)))} loading={m.isPending} submitLabel="Saxla" error={error} size="lg">
      <ul className="flex flex-col gap-4">
        {rows.map((r, i) => (
          <li key={i} className="rounded-card border border-line p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <Checkbox label="Əsas əlaqə şəxsi" checked={r.lead} onChange={(e) => setRows(rows.map((x, j) => ({ ...x, lead: j === i ? e.target.checked : e.target.checked ? false : x.lead })))} />
              <IconButton label="Səyahətçini sil" disabled={rows.length === 1} onClick={() => setRows(rows.filter((_, j) => j !== i))}><Trash2 size={16} /></IconButton>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field className="sm:col-span-2" label="Ad və soyad" required><Input value={r.fullName} onChange={(e) => set(i, { fullName: e.target.value })} /></Field>
              <Field label="Növ"><Select value={r.passengerType} onChange={(e) => set(i, { passengerType: e.target.value })}><option value="ADULT">Böyük</option><option value="CHILD">Uşaq (2–11)</option><option value="INFANT">Körpə (0–1)</option></Select></Field>
              <Field label="Doğum tarixi" error={birthDateIssue(r.birthDate) ?? undefined}><DatePicker value={r.birthDate} {...birthLimits()} yearPicker onChange={(v) => set(i, { birthDate: v })} /></Field>
              <Field label="Cins"><Select value={r.gender} onChange={(e) => set(i, { gender: e.target.value })}><option value="">Göstərilməyib</option><option value="M">Kişi</option><option value="F">Qadın</option></Select></Field>
              <Field label="Vətəndaşlıq"><Input value={r.citizenship} onChange={(e) => set(i, { citizenship: e.target.value })} /></Field>
              <Field label="Pasport nömrəsi"><Input value={r.passportNumber} onChange={(e) => set(i, { passportNumber: e.target.value })} /></Field>
              <Field label="Pasportun bitmə tarixi"><DatePicker value={r.passportExpiry} onChange={(v) => set(i, { passportExpiry: v })} /></Field>
            </div>
          </li>
        ))}
      </ul>
      <Button variant="tertiary" size="sm" iconStart={<Plus size={16} />} onClick={() => setRows([...rows, emptyTraveler()])}>Səyahətçi əlavə et</Button>
    </FormDialog>
  );
}

// ---- documents ----
export function DocumentDialog({ booking, onClose, onDone }: { booking: BookingDetail; onClose: () => void; onDone: Done }) {
  const toast = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [kind, setKind] = useState('VOUCHER');
  const [note, setNote] = useState('');
  const { m, error, run } = useSubmit(async () => {
    const form = new FormData();
    form.append('file', file!);
    form.append('purpose', 'DOCUMENT');
    const up = await api.upload<UploadedFile>(`${B}/files`, form);
    return api.post<BookingDetail>(`${B}/bookings/${booking.id}/documents`, { fileId: up.id, kind, note: note.trim() || null });
  }, (b) => { onDone(b, 'Sənəd əlavə edildi'); onClose(); });
  void toast;
  return (
    <FormDialog title="Sənəd əlavə et" description="PDF və ya şəkil, 10 MB-a qədər." onClose={onClose} formId="booking-doc" onSubmit={(e) => run(e, Boolean(file))} loading={m.isPending} submitLabel="Yüklə" disabled={!file} error={error}>
      <FileDropzone onFiles={(f) => setFile(f[0] ?? null)} label={file ? file.name : 'Fayl seçin'} hint="Sürüşdürün və ya seçin" accept="application/pdf,image/jpeg,image/png,image/webp" />
      <Field label="Növ"><Select value={kind} onChange={(e) => setKind(e.target.value)}>{bookingDocKinds.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
      <Field label="Qeyd"><Input value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} /></Field>
    </FormDialog>
  );
}

// ---- contact, notes, assignee ----
export function EditBookingDialog({ booking, onClose, onDone }: { booking: BookingDetail; onClose: () => void; onDone: Done }) {
  const { can } = useAuth();
  const canAssign = can('employees.view');
  const members = useQuery({ queryKey: ['employees', 'pick'], queryFn: () => api.get<Page<{ id: string; fullName: string }>>(`${B}/employees`, { status: 'ACTIVE', size: 100 }), enabled: canAssign });
  const [f, setF] = useState({ contactName: booking.contactName, contactPhone: booking.contactPhone ?? '', contactEmail: booking.contactEmail ?? '', customerNote: booking.customerNote ?? '', internalNote: booking.internalNote ?? '', assignedMemberId: booking.assignedMemberId ?? '' });
  const { m, error, errors, run } = useSubmit(
    () => api.patch<BookingDetail>(`${B}/bookings/${booking.id}`, { ...f, contactEmail: f.contactEmail.trim() || null, contactPhone: f.contactPhone.trim() || null, customerNote: f.customerNote.trim() || null, internalNote: f.internalNote.trim() || null, assignedMemberId: f.assignedMemberId || null }),
    (b) => { onDone(b, 'Dəyişikliklər saxlanıldı'); onClose(); },
  );
  return (
    <FormDialog title="Rezervasiyanı redaktə et" onClose={onClose} formId="booking-edit" onSubmit={(e) => run(e, f.contactName.trim().length > 0 && !emailIssue(f.contactEmail))} loading={m.isPending} submitLabel="Saxla" error={error} size="lg">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Əlaqə şəxsi" error={errors.contactName} required><Input value={f.contactName} onChange={(e) => setF({ ...f, contactName: e.target.value })} /></Field>
        {can('customers.contact') && <>
          <Field label="Telefon" error={errors.contactPhone}><Input type="tel" value={f.contactPhone} onChange={(e) => setF({ ...f, contactPhone: e.target.value })} /></Field>
          <EmailField value={f.contactEmail} onChange={(v) => setF({ ...f, contactEmail: v })} error={errors.contactEmail} />
        </>}
      </div>
      {canAssign && (
        <Field label="Məsul əməkdaş"><Select value={f.assignedMemberId} onChange={(e) => setF({ ...f, assignedMemberId: e.target.value })}><option value="">Təyin edilməyib</option>{members.data?.items.map((x) => <option key={x.id} value={x.id}>{x.fullName}</option>)}</Select></Field>
      )}
      <Field label="Müştəri üçün qeyd"><Textarea rows={2} maxLength={2000} value={f.customerNote} onChange={(e) => setF({ ...f, customerNote: e.target.value })} /></Field>
      <Field label="Daxili qeyd" helper="Yalnız komandanız görür"><Textarea rows={3} maxLength={4000} value={f.internalNote} onChange={(e) => setF({ ...f, internalNote: e.target.value })} /></Field>
    </FormDialog>
  );
}
