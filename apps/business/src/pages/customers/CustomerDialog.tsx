import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, DatePicker, Dialog, Field, FormStack, Input, Select, Textarea, useToast } from '@aztrip/ui';
import type { CustomerForm, CustomerOverview, Page } from '@aztrip/api';
import { errorMessage } from '@aztrip/api';
import { useState, type FormEvent } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { api, B } from '../../lib/api';
import { fieldErrors } from '../../lib/form';
import { customerSources } from '../../lib/labels';

const txt = (v: string): string | null => (v.trim() === '' ? null : v);

/** Create (no `customer`) or edit a customer. */
export function CustomerDialog({ customer, onClose, onSaved }: { customer?: CustomerOverview; onClose: () => void; onSaved: (c: CustomerOverview) => void }) {
  const { can } = useAuth();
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
  const set = <K extends keyof CustomerForm>(k: K, v: CustomerForm[K]) => setF((x) => ({ ...x, [k]: v }));

  const save = useMutation({
    mutationFn: () => {
      const body = { ...f, fullName: f.fullName.trim() };
      return customer ? api.put<CustomerOverview>(`${B}/customers/${customer.id}`, body) : api.post<CustomerOverview>(`${B}/customers`, body);
    },
    onSuccess: (c) => {
      void qc.invalidateQueries({ queryKey: ['customers'] });
      toast.show({ tone: 'success', title: customer ? 'Dəyişikliklər saxlanıldı' : 'Müştəri əlavə edildi' });
      onSaved(c);
      onClose();
    },
    onError: (e) => { setErrors(fieldErrors(e)); setError(errorMessage(e)); },
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!f.fullName.trim()) return setErrors({ fullName: 'Ad tələb olunur' });
    setErrors({});
    save.mutate();
  }

  return (
    <Dialog open onClose={onClose} title={customer ? 'Müştərini redaktə et' : 'Yeni müştəri'} size="lg"
      footer={<><Button variant="secondary" onClick={onClose}>Ləğv et</Button><Button type="submit" form="customer-form" loading={save.isPending}>Saxla</Button></>}>
      <form id="customer-form" onSubmit={submit} noValidate>
        <FormStack>
          {error && !Object.keys(errors).length && <Alert tone="danger">{error}</Alert>}
          <Field label="Ad və soyad" error={errors.fullName} required><Input value={f.fullName} maxLength={160} onChange={(e) => set('fullName', e.target.value)} autoFocus /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Telefon" error={errors.phone}><Input type="tel" value={f.phone ?? ''} onChange={(e) => set('phone', txt(e.target.value))} placeholder="+994 50 123 45 67" /></Field>
            <Field label="E-poçt" error={errors.email}><Input type="email" value={f.email ?? ''} onChange={(e) => set('email', txt(e.target.value))} /></Field>
            <Field label="Doğum tarixi"><DatePicker value={f.birthDate} max={new Date().toISOString().slice(0, 10)} onChange={(v) => set('birthDate', v)} /></Field>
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
