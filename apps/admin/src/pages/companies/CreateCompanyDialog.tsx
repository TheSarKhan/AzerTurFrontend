import { Button, Field, Input, useToast } from '@aztrip/ui';
import { Wand2 } from 'lucide-react';
import { useState } from 'react';
import { FormDialog, useSubmit } from '../../components/FormDialog';
import { generatePassword, passwordProblem } from '../../lib/password';
import { api, A } from '../../lib/api';

/** Opens a company account on the company's behalf; it is approved at once. */
export function CreateCompanyDialog({ onClose, onDone }: { onClose: () => void; onDone: (id: string) => void }) {
  const toast = useToast();
  const [f, setF] = useState({ name: '', voen: '', fullName: '', phone: '', email: '', password: '' });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const problem = f.password ? passwordProblem(f.password) : undefined;
  const { m, error, errors, run } = useSubmit(
    () => api.post<{ id: string }>(`${A}/companies`, {
      legalName: f.name.trim(), brandName: f.name.trim(), voen: f.voen.trim(), fullName: f.fullName.trim(),
      phone: f.phone.trim(), email: f.email.trim(), password: f.password, categoryIds: [],
    }),
    (c) => { toast.show({ tone: 'success', title: 'Şirkət hesabı yaradıldı' }); onDone(c.id); },
  );
  const valid = Boolean(f.name.trim() && /^\d{10}$/.test(f.voen.trim()) && f.fullName.trim() && f.phone.trim() && f.email.trim() && f.password) && !problem;
  return (
    <FormDialog title="Şirkət əlavə et" description="Hesab dərhal təsdiqlənmiş olur. Parolu şirkətə siz verin." onClose={onClose} formId="company-create" onSubmit={(e) => run(e, valid)} loading={m.isPending} disabled={!valid} submitLabel="Yarat" error={error}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Şirkətin adı" required error={errors.legalName ?? errors.brandName}><Input value={f.name} maxLength={160} onChange={set('name')} autoFocus /></Field>
        <Field label="VÖEN" required error={errors.voen ?? (f.voen && !/^\d{10}$/.test(f.voen.trim()) ? '10 rəqəm olmalıdır' : undefined)}><Input inputMode="numeric" value={f.voen} maxLength={10} onChange={set('voen')} /></Field>
        <Field label="Rəhbərin adı" required error={errors.fullName}><Input value={f.fullName} maxLength={160} onChange={set('fullName')} /></Field>
        <Field label="Telefon" required error={errors.phone}><Input type="tel" value={f.phone} maxLength={32} onChange={set('phone')} placeholder="+994 50 123 45 67" /></Field>
        <Field label="E-poçt (giriş üçün)" required error={errors.email}><Input type="email" value={f.email} maxLength={254} onChange={set('email')} /></Field>
        <Field label="Parol" required error={errors.password ?? problem}><Input value={f.password} autoComplete="off" spellCheck={false} maxLength={72} onChange={set('password')} /></Field>
      </div>
      <div><Button type="button" variant="secondary" size="sm" iconStart={<Wand2 size={16} />} onClick={() => setF({ ...f, password: generatePassword() })}>Parol yarat</Button></div>
    </FormDialog>
  );
}
