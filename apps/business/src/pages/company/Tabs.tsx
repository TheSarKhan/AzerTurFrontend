import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Checkbox, ConfirmDialog, DataTable, Dialog, Field, FileDropzone, FormStack, IconButton, Input, Select, Skeleton, StatusText, formatDate, formatDateTime, useToast, type Column } from '@aztrip/ui';
import type { BankAccount, CompanyDocument, CompanyHistoryItem, CompanyView } from '@aztrip/api';
import { errorMessage } from '@aztrip/api';
import { Eye, Pencil, Plus, Star, Trash2, Upload } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { api, B } from '../../lib/api';
import { fieldErrors } from '../../lib/form';
import { formatIban, validIban } from '../../lib/iban';
import { companyStatusLabels, documentKinds, documentStatus } from '../../lib/labels';
import { useCategories, useCurrencies } from '../../lib/reference';

// ---------------- documents ----------------
export function DocumentsTab({ canEdit, onChanged }: { canEdit: boolean; onChanged: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const docs = useQuery({ queryKey: ['company', 'documents'], queryFn: () => api.get<CompanyDocument[]>(`${B}/company/documents`) });
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<CompanyDocument | null>(null);
  const kindLabel = (k: string) => documentKinds.find(([v]) => v === k)?.[1] ?? k;

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`${B}/company/documents/${id}`),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['company', 'documents'] }); onChanged(); toast.show({ tone: 'success', title: 'Sənəd silindi' }); },
    onError: (e) => toast.show({ tone: 'danger', title: errorMessage(e) }),
    onSettled: () => setRemoving(null),
  });
  async function view(d: CompanyDocument) {
    try {
      const { blob } = await api.download(`${B}/files/${d.fileId}`);
      window.open(URL.createObjectURL(blob), '_blank', 'noopener');
    } catch (e) {
      toast.show({ tone: 'danger', title: errorMessage(e) });
    }
  }

  const columns: Column<CompanyDocument>[] = [
    { key: 'kind', header: 'Növ', className: 'whitespace-nowrap', cell: (d) => <span className="font-semibold">{kindLabel(d.kind)}</span> },
    { key: 'file', header: 'Fayl', hideOnMobile: true, cell: (d) => <span className="text-fg-2">{d.fileName}</span> },
    { key: 'date', header: 'Yüklənib', hideOnMobile: true, className: 'whitespace-nowrap', cell: (d) => formatDate(d.createdAt) },
    { key: 'status', header: 'Yoxlama', cell: (d) => (
      <div><StatusText tone={documentStatus[d.status]?.tone}>{documentStatus[d.status]?.label ?? d.status}</StatusText>{d.reviewNote && <p className="type-caption mt-0.5 text-fg-2">{d.reviewNote}</p>}</div>
    ) },
    { key: 'actions', header: <span className="sr-only">Əməliyyatlar</span>, align: 'right', width: '104px', cell: (d) => (
      <div className="flex justify-end gap-1"><IconButton label="Bax" onClick={() => void view(d)}><Eye size={18} /></IconButton>{canEdit && d.status !== 'ACCEPTED' && <IconButton label="Sil" onClick={() => setRemoving(d)}><Trash2 size={18} /></IconButton>}</div>
    ) },
  ];

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="type-p-body text-fg-2">Qeydiyyatı təsdiq üçün ən azı bir sənəd (məsələn, VÖEN şəhadətnaməsi) yükləyin. Sənədlər yalnız yoxlama üçün görünür.</p>
        {canEdit && <Button iconStart={<Upload size={18} />} onClick={() => setAdding(true)}>Sənəd yüklə</Button>}
      </div>
      <DataTable caption="Sənədlər" columns={columns} rows={docs.data} rowKey={(d) => d.id} loading={docs.isLoading} error={docs.isError} onRetry={() => void docs.refetch()}
        emptyState={<div className="p-6 text-center text-fg-2">Hələlik sənəd yüklənməyib.</div>} />
      {adding && <UploadDocumentDialog onClose={() => setAdding(false)} onDone={() => { setAdding(false); void qc.invalidateQueries({ queryKey: ['company', 'documents'] }); onChanged(); }} />}
      <ConfirmDialog open={removing !== null} onClose={() => setRemoving(null)} destructive title="Sənədi sil" description={removing ? `"${removing.fileName}" silinəcək.` : undefined} confirmLabel="Sil" loading={remove.isPending} onConfirm={() => removing && remove.mutate(removing.id)} />
    </div>
  );
}

function UploadDocumentDialog({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [kind, setKind] = useState('VOEN_CERTIFICATE');
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const upload = useMutation({
    mutationFn: async () => {
      const form = new FormData();
      form.append('file', file!);
      form.append('purpose', 'DOCUMENT');
      const up = await api.upload<{ id: string }>(`${B}/files`, form);
      return api.post(`${B}/company/documents`, { kind, fileId: up.id });
    },
    onSuccess: () => { toast.show({ tone: 'success', title: 'Sənəd yükləndi' }); onDone(); },
    onError: (e) => setError(errorMessage(e)),
  });
  return (
    <Dialog open onClose={onClose} title="Sənəd yüklə" description="PDF, JPG, PNG və ya WebP, 15 MB-a qədər."
      footer={<><Button variant="secondary" onClick={onClose}>Ləğv et</Button><Button onClick={() => upload.mutate()} loading={upload.isPending} disabled={!file}>Yüklə</Button></>}>
      <FormStack>
        {error && <Alert tone="danger">{error}</Alert>}
        <Field label="Sənədin növü" required><Select value={kind} onChange={(e) => setKind(e.target.value)}>{documentKinds.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
        {file ? (
          <p className="type-p-body flex items-center justify-between rounded-card border border-line p-3"><span className="truncate">{file.name}</span><Button variant="tertiary" size="sm" onClick={() => setFile(null)}>Dəyiş</Button></p>
        ) : (
          <FileDropzone accept="application/pdf,image/jpeg,image/png,image/webp" maxSizeMb={15} label="Faylı bura sürüşdürün və ya seçin" hint="PDF, JPG, PNG, WebP" onFiles={(f) => setFile(f[0] ?? null)} />
        )}
      </FormStack>
    </Dialog>
  );
}

// ---------------- bank accounts ----------------
export function BankTab({ canEdit, onChanged }: { canEdit: boolean; onChanged: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const accounts = useQuery({ queryKey: ['company', 'banks'], queryFn: () => api.get<BankAccount[]>(`${B}/company/bank-accounts`) });
  const [editing, setEditing] = useState<BankAccount | 'new' | null>(null);
  const [removing, setRemoving] = useState<BankAccount | null>(null);
  const refresh = () => { void qc.invalidateQueries({ queryKey: ['company', 'banks'] }); onChanged(); };
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`${B}/company/bank-accounts/${id}`),
    onSuccess: () => { refresh(); toast.show({ tone: 'success', title: 'Hesab silindi' }); },
    onError: (e) => toast.show({ tone: 'danger', title: errorMessage(e) }),
    onSettled: () => setRemoving(null),
  });
  const columns: Column<BankAccount>[] = [
    { key: 'bank', header: 'Bank', className: 'whitespace-nowrap', cell: (a) => <span className="font-semibold">{a.bankName}</span> },
    { key: 'holder', header: 'Hesab sahibi', hideOnMobile: true, className: 'whitespace-nowrap', cell: (a) => a.accountHolder },
    { key: 'iban', header: 'IBAN', className: 'whitespace-nowrap num', cell: (a) => formatIban(a.iban) },
    { key: 'cur', header: 'Valyuta', cell: (a) => a.currency },
    { key: 'primary', header: '', cell: (a) => (a.primary ? <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary"><Star size={14} className="fill-brand text-brand" aria-hidden="true" />Əsas</span> : null) },
    { key: 'actions', header: <span className="sr-only">Əməliyyatlar</span>, align: 'right', width: '104px', cell: (a) => canEdit && <div className="flex justify-end gap-1"><IconButton label="Redaktə et" onClick={() => setEditing(a)}><Pencil size={18} /></IconButton><IconButton label="Sil" onClick={() => setRemoving(a)}><Trash2 size={18} /></IconButton></div> },
  ];
  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="type-p-body text-fg-2">Komissiya və hesablaşmalar üçün bank rekvizitləriniz. Müştərilər ödənişi birbaşa sizə edir.</p>
        {canEdit && <Button iconStart={<Plus size={18} />} onClick={() => setEditing('new')}>Hesab əlavə et</Button>}
      </div>
      <DataTable caption="Bank hesabları" columns={columns} rows={accounts.data} rowKey={(a) => a.id} loading={accounts.isLoading} error={accounts.isError} onRetry={() => void accounts.refetch()}
        emptyState={<div className="p-6 text-center text-fg-2">Hələlik bank hesabı yoxdur.</div>} />
      {editing !== null && <BankDialog account={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onDone={() => { setEditing(null); refresh(); }} />}
      <ConfirmDialog open={removing !== null} onClose={() => setRemoving(null)} destructive title="Hesabı sil" description={removing ? `${removing.bankName} hesabı silinəcək.` : undefined} confirmLabel="Sil" loading={remove.isPending} onConfirm={() => removing && remove.mutate(removing.id)} />
    </div>
  );
}

function BankDialog({ account, onClose, onDone }: { account: BankAccount | null; onClose: () => void; onDone: () => void }) {
  const currencies = useCurrencies();
  const [f, setF] = useState({ bankName: account?.bankName ?? '', accountHolder: account?.accountHolder ?? '', iban: account ? formatIban(account.iban) : '', swift: account?.swift ?? '', currency: account?.currency ?? 'AZN', primary: account?.primary ?? false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: () => {
      const body = { ...f, iban: f.iban.replace(/\s+/g, '').toUpperCase(), swift: f.swift.trim() || null };
      return account ? api.put(`${B}/company/bank-accounts/${account.id}`, body) : api.post(`${B}/company/bank-accounts`, body);
    },
    onSuccess: onDone,
    onError: (e) => { setErrors(fieldErrors(e)); setError(errorMessage(e)); },
  });
  function submit(e: FormEvent) {
    e.preventDefault();
    const local: Record<string, string> = {};
    if (!f.bankName.trim()) local.bankName = 'Bank adı tələb olunur';
    if (!f.accountHolder.trim()) local.accountHolder = 'Hesab sahibi tələb olunur';
    if (!validIban(f.iban)) local.iban = 'IBAN düzgün deyil (məsələn, AZ21 NABZ 0000 0000 1370 1000 1944)';
    setErrors(local);
    if (Object.keys(local).length === 0) save.mutate();
  }
  return (
    <Dialog open onClose={onClose} title={account ? 'Hesabı redaktə et' : 'Bank hesabı əlavə et'}
      footer={<><Button variant="secondary" onClick={onClose}>Ləğv et</Button><Button type="submit" form="bank-form" loading={save.isPending}>Saxla</Button></>}>
      <form id="bank-form" onSubmit={submit} noValidate>
        <FormStack>
          {error && !Object.keys(errors).length && <Alert tone="danger">{error}</Alert>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Bank" error={errors.bankName} required><Input value={f.bankName} onChange={(e) => setF({ ...f, bankName: e.target.value })} autoFocus /></Field>
            <Field label="Valyuta"><Select value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value })}>{(currencies.data ?? [{ code: 'AZN', name: '', symbol: '' }]).map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}</Select></Field>
          </div>
          <Field label="Hesab sahibi" error={errors.accountHolder} required><Input value={f.accountHolder} onChange={(e) => setF({ ...f, accountHolder: e.target.value })} /></Field>
          <Field label="IBAN" error={errors.iban} required><Input className="num" value={f.iban} onChange={(e) => setF({ ...f, iban: e.target.value.toUpperCase() })} placeholder="AZ00 XXXX 0000 0000 0000 0000 0000" /></Field>
          <Field label="SWIFT" helper="İstəyə bağlıdır"><Input value={f.swift} maxLength={11} onChange={(e) => setF({ ...f, swift: e.target.value.toUpperCase() })} /></Field>
          <Checkbox label="Əsas hesab" checked={f.primary} onChange={(e) => setF({ ...f, primary: e.target.checked })} />
        </FormStack>
      </form>
    </Dialog>
  );
}

// ---------------- services and settings ----------------
function useSettingsSave(onSaved: () => void) {
  const toast = useToast();
  return useMutation({
    mutationFn: (body: { holdHours: number; categoryIds: string[] }) => api.put(`${B}/company/settings`, body),
    onSuccess: () => { toast.show({ tone: 'success', title: 'Dəyişikliklər saxlanıldı' }); onSaved(); },
    onError: (e) => toast.show({ tone: 'danger', title: errorMessage(e) }),
  });
}

export function CategoriesPanel({ company, canEdit, onSaved }: { company: CompanyView; canEdit: boolean; onSaved: () => void }) {
  const cats = useCategories();
  const [ids, setIds] = useState(company.categoryIds);
  const dirty = JSON.stringify([...ids].sort()) !== JSON.stringify([...company.categoryIds].sort());
  const save = useSettingsSave(onSaved);
  return (
    <div>
      <p className="type-p-body mb-4 text-fg-2">Səyahət sorğuları yalnız seçdiyiniz kateqoriyalar üzrə sizə göndərilir.</p>
      {cats.isLoading ? <Skeleton className="h-40 w-full" /> : (
        <div className="grid gap-3 sm:grid-cols-2">
          {cats.data?.map((c) => <Checkbox key={c.id} label={c.nameAz} disabled={!canEdit} checked={ids.includes(c.id)} onChange={(e) => setIds((l) => (e.target.checked ? [...l, c.id] : l.filter((x) => x !== c.id)))} />)}
        </div>
      )}
      {canEdit && <Button className="mt-6" onClick={() => save.mutate({ holdHours: company.holdHours, categoryIds: ids })} loading={save.isPending} disabled={!dirty}>Saxla</Button>}
    </div>
  );
}

export function HoldPanel({ company, canEdit, onSaved }: { company: CompanyView; canEdit: boolean; onSaved: () => void }) {
  const [hours, setHours] = useState(String(company.holdHours));
  const ok = /^\d+$/.test(hours) && Number(hours) >= 1 && Number(hours) <= 720;
  const save = useSettingsSave(onSaved);
  return (
    <div>
      <p className="type-p-body mb-4 text-fg-2">Müddət bitəndə təsdiqlənməmiş sorğu avtomatik bağlanır və yerlər azad olunur.</p>
      <Field label="Saxlanma müddəti" error={ok ? undefined : '1 ilə 720 arasında tam ədəd'} helper="Standart: 24 saat"><Input type="number" min={1} max={720} value={hours} disabled={!canEdit} onChange={(e) => setHours(e.target.value)} suffix="saat" /></Field>
      {canEdit && <Button className="mt-6" onClick={() => save.mutate({ holdHours: Number(hours), categoryIds: company.categoryIds })} loading={save.isPending} disabled={!ok || Number(hours) === company.holdHours}>Saxla</Button>}
    </div>
  );
}

// ---------------- history ----------------
export function HistoryTab() {
  const q = useQuery({ queryKey: ['company', 'history'], queryFn: () => api.get<CompanyHistoryItem[]>(`${B}/company/history`) });
  if (q.isLoading) return <Skeleton className="h-40 w-full" />;
  if (!q.data?.length) return <p className="type-p-body text-fg-2">Hələlik status dəyişikliyi yoxdur.</p>;
  return (
    <ol className="relative flex flex-col gap-5 before:absolute before:bottom-3 before:left-[11px] before:top-3 before:w-px before:bg-line">
      {q.data.map((h, i) => (
        <li key={i} className="relative flex gap-4">
          <span className="relative z-10 mt-1 size-6 shrink-0 rounded-full border-4 border-white bg-brand ring-1 ring-line" aria-hidden="true" />
          <div className="min-w-0">
            <p className="type-p-body font-semibold text-fg">{companyStatusLabels[h.toStatus] ?? h.toStatus}</p>
            {h.reason && <p className="type-p-body text-fg-2">{h.reason}</p>}
            <p className="type-caption text-muted">{formatDateTime(h.createdAt)}{h.actorName ? `, ${h.actorName}` : ''}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
