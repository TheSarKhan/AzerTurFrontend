import { useMutation } from '@tanstack/react-query';
import { Alert, Button, Dialog, FormStack } from '@aztrip/ui';
import { errorMessage } from '@aztrip/api';
import { useState, type FormEvent, type ReactNode } from 'react';
import { fieldErrors } from '../lib/form';

/** A form dialog whose submit button is wired to a mutation. */
export function FormDialog({ title, description, onClose, formId, onSubmit, loading, submitLabel, destructive, disabled, children, error, size }: {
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

export function useSubmit<T>(fn: () => Promise<T>, onOk: (r: T) => void) {
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const m = useMutation({ mutationFn: fn, onSuccess: onOk, onError: (e) => { setError(errorMessage(e)); setErrors(fieldErrors(e)); } });
  const run = (e: FormEvent, valid: boolean) => { e.preventDefault(); setError(null); setErrors({}); if (valid) m.mutate(); };
  return { m, error, errors, run };
}

export const num = (v: string): number | null => (v.trim() === '' || Number.isNaN(Number(v)) ? null : Number(v));
