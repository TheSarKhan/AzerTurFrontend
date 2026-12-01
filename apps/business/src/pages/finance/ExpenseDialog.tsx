import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, DatePicker, Dialog, Field, FormStack, Input, Select, useToast } from '@aztrip/ui';
import type { ExpenseView } from '@aztrip/api';
import { errorMessage } from '@aztrip/api';
import { useState, type FormEvent } from 'react';
import { api, B } from '../../lib/api';
import { fieldErrors } from '../../lib/form';
import { expenseCategories } from '../../lib/labels';
import { useCurrencies } from '../../lib/reference';

/** Create (no `expense`) or edit an expense. */
export function ExpenseDialog({ expense, onClose }: { expense?: ExpenseView; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const currencies = useCurrencies();
  const [f, setF] = useState({
    category: expense?.category ?? 'OTHER', amount: expense ? String(expense.amount) : '', currency: expense?.currency ?? 'AZN',
    incurredOn: expense?.incurredOn ?? new Date().toISOString().slice(0, 10), vendor: expense?.vendor ?? '', description: expense?.description ?? '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: () => {
      const body = { category: f.category, amount: Number(f.amount), currency: f.currency, incurredOn: f.incurredOn, vendor: f.vendor.trim() || null, description: f.description.trim() || null };
      return expense ? api.put<ExpenseView>(`${B}/finance/expenses/${expense.id}`, body) : api.post<ExpenseView>(`${B}/finance/expenses`, body);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['finance'] });
      void qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast.show({ tone: 'success', title: expense ? 'Xərc yeniləndi' : 'Xərc əlavə edildi' });
      onClose();
    },
    onError: (e) => { setErrors(fieldErrors(e)); setError(errorMessage(e)); },
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const local: Record<string, string> = {};
    const amount = Number(f.amount);
    if (!f.amount.trim() || Number.isNaN(amount) || amount <= 0) local.amount = 'Məbləğ 0-dan çox olmalıdır';
    if (!f.incurredOn) local.incurredOn = 'Tarix seçin';
    setErrors(local);
    if (Object.keys(local).length === 0) save.mutate();
  }

  return (
    <Dialog open onClose={onClose} title={expense ? 'Xərci redaktə et' : 'Xərc əlavə et'}
      footer={<><Button variant="secondary" onClick={onClose}>Ləğv et</Button><Button type="submit" form="expense-form" loading={save.isPending}>Saxla</Button></>}>
      <form id="expense-form" onSubmit={submit} noValidate>
        <FormStack>
          {error && !Object.keys(errors).length && <Alert tone="danger">{error}</Alert>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Kateqoriya" error={errors.category} required><Select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{expenseCategories.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
            <Field label="Tarix" error={errors.incurredOn} required><DatePicker value={f.incurredOn} max={new Date().toISOString().slice(0, 10)} onChange={(v) => setF({ ...f, incurredOn: v ?? '' })} /></Field>
            <Field label="Məbləğ" error={errors.amount} required><Input type="number" min={0.01} step="0.01" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} autoFocus /></Field>
            <Field label="Valyuta" required><Select value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value })}>{(currencies.data ?? [{ code: 'AZN', name: 'AZN', symbol: '₼' }]).map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}</Select></Field>
          </div>
          <Field label="Təchizatçı" helper="Məsələn, otel və ya aviaşirkət"><Input value={f.vendor} maxLength={160} onChange={(e) => setF({ ...f, vendor: e.target.value })} /></Field>
          <Field label="Təsvir"><Input value={f.description} maxLength={500} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
        </FormStack>
      </form>
    </Dialog>
  );
}
