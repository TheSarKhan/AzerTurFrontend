import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, DatePicker, Dialog, Field, FormStack, Input, Select, Textarea, useToast } from '@aztrip/ui';
import type { CustomerForm, CustomerOverview, Page } from '@aztrip/api';
import { errorMessage, isApiError } from '@aztrip/api';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../../auth/AuthProvider';
import { api, B } from '../../lib/api';
import { fieldErrors } from '../../lib/form';
import { customerSources } from '../../lib/labels';
import { phoneIssue } from '../../lib/phone';
import { EmailField } from '../../components/EmailField';
import { emailIssue } from '../../lib/email';
import { CUSTOMER_MIN_AGE, birthDateIssue, birthLimits } from '../../lib/birthDate';

const txt = (v: string): string | null => (v.trim() === '' ? null : v);

/** Create (no `customer`) or edit a customer. */
export function CustomerDialog({ customer, onClose, onSaved }: { customer?: CustomerOverview; onClose: () => void; onSaved: (c: CustomerOverview) => void }) {
  const { can } = useAuth();
  // an existing customer's contacts stay as they are for a role that may not see them
  const hidden = Boolean(customer) && !can('customers.contact');
  const qc = useQueryClient();
  const toast = useToast();
  const canAssign = can('employees.view');
  const members = useQuery({ queryKey: ['employees', 'pick'], queryFn: () => api.get<Page<{ id: string; fullName: string }>>(`${B}/employees`, { status: 'ACTIVE', size: 100 }), enabled: canAssign });
  const [f, setF] = useState<CustomerForm>({
    fullName: customer?.fullName ?? '', phone: customer?.phone ?? null, email: customer?.email ?? null, birthDate: customer?.birthDate ?? null,
    source: customer?.source ?? 'OFFICE', assignedMemberId: customer?.assignedMemberId ?? null, notes: customer?.notes ?? null,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [dup, setDup] = useState<{ id: string; name: string; message: string } | null>(null);
  const set = <K extends keyof CustomerForm>(k: K, v: CustomerForm[K]) => setF((x) => ({ ...x, [k]: v }));

  const save = useMutation({
    mutationFn: (force: boolean) => {
      const body = { ...f, fullName: f.fullName.trim(), email: f.email?.trim() || null };
      const q = force ? '?force=true' : '';
      return customer ? api.put<CustomerOverview>(`${B}/customers/${customer.id}${q}`, body) : api.post<CustomerOverview>(`${B}/customers${q}`, body);
    },
    onSuccess: (c) => {
      void qc.invalidateQueries({ queryKey: ['customers'] });
      toast.show({ tone: 'success', title: customer ? 'Dəyişikliklər saxlanıldı' : 'Müştəri əlavə edildi' });
      onClose(); // close first: closing resets ?new=1, and the navigation after it must be the last word
      onSaved(c);
    },
    onError: (e) => {
      if (isApiError(e) && e.code === 'DUPLICATE_CUSTOMER' && e.fields.existingId) { setDup({ id: e.fields.existingId, name: e.fields.existingName ?? '', message: e.message }); return; }
      setErrors(fieldErrors(e));
      setError(errorMessage(e));
    },
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setDup(null);
    const local: Record<string, string> = {};
    if (!f.fullName.trim()) local.fullName = 'Ad tələb olunur';
    const bad = phoneIssue(f.phone);
    if (bad) local.phone = bad;
    const badEmail = emailIssue(f.email);
    if (badEmail) local.email = badEmail;
    const badBirth = birthDateIssue(f.birthDate, CUSTOMER_MIN_AGE);
    if (badBirth) local.birthDate = badBirth;
    if (!hidden && !f.phone?.trim() && !f.email?.trim()) local.phone = 'Telefon və ya e-poçt göstərilməlidir';
    setErrors(local);
    if (Object.keys(local).length === 0) save.mutate(false);
  }

  return (
    <Dialog open onClose={onClose} title={customer ? 'Müştərini redaktə et' : 'Yeni müştəri'} size="lg"
      footer={<><Button variant="secondary" onClick={onClose}>Ləğv et</Button><Button type="submit" form="customer-form" loading={save.isPending && !dup}>Saxla</Button></>}>
      <form id="customer-form" onSubmit={submit} noValidate>
        <FormStack>
          {error && !Object.keys(errors).length && <Alert tone="danger">{error}</Alert>}
          {dup && (
            <Alert tone="warning" title="Belə müştəri artıq var" action={<div className="flex flex-wrap gap-2"><Link to={`/customers/${dup.id}`} onClick={onClose} className="inline-flex min-h-9 items-center rounded-control border border-line-input bg-white px-3 text-sm font-semibold text-fg hover:bg-page-alt">Mövcud müştərini aç</Link><Button size="sm" variant="secondary" loading={save.isPending} onClick={() => save.mutate(true)}>Yenə də saxla</Button></div>}>
              {dup.message}. Eyni nömrəni bölüşən iki ayrı şəxsdirsə, "Yenə də saxla" seçin.
            </Alert>
          )}
          <Field label="Ad və soyad" error={errors.fullName} required><Input value={f.fullName} maxLength={160} onChange={(e) => set('fullName', e.target.value)} autoFocus /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            {!hidden && <>
              <Field label="Telefon" error={errors.phone}><Input type="tel" value={f.phone ?? ''} onChange={(e) => set('phone', txt(e.target.value))} placeholder="+994 50 123 45 67" /></Field>
              <EmailField value={f.email ?? ''} onChange={(v) => set('email', txt(v))} error={errors.email} />
            </>}
            <Field label="Doğum tarixi" error={birthDateIssue(f.birthDate, CUSTOMER_MIN_AGE) ?? errors.birthDate}><DatePicker value={f.birthDate} {...birthLimits(CUSTOMER_MIN_AGE)} yearPicker onChange={(v) => { set('birthDate', v); setErrors(({ birthDate: _old, ...rest }) => rest); }} /></Field>
            <Field label="Mənbə"><Select value={f.source} onChange={(e) => set('source', e.target.value)}>{customerSources.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
          </div>
          {canAssign && (
            <Field label="Məsul əməkdaş"><Select value={f.assignedMemberId ?? ''} onChange={(e) => set('assignedMemberId', txt(e.target.value))}><option value="">Təyin edilməyib</option>{members.data?.items.map((m) => <option key={m.id} value={m.id}>{m.fullName}</option>)}</Select></Field>
          )}
          <Field label="Qeydlər" helper="Yalnız komandanız görür"><Textarea rows={4} maxLength={5000} value={f.notes ?? ''} onChange={(e) => set('notes', txt(e.target.value))} /></Field>
        </FormStack>
      </form>
    </Dialog>
  );
}
