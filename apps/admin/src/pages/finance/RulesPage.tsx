import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, CardHeader, Checkbox, ConfirmDialog, DataTable, DatePicker, EmptyState, Field, Input, PageHeader, Select, Textarea, formatDate, useToast, type Column } from '@aztrip/ui';
import type { Page, ServiceCategory } from '@aztrip/api';
import { errorMessage } from '@aztrip/api';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { FormDialog, num, useSubmit } from '../../components/FormDialog';
import { StatusPill } from '../../components/StatusPill';
import { api, A } from '../../lib/api';
import type { AdminCompanyRow, CommissionRule } from '../../lib/types';

function useCompanies() {
  return useQuery({ queryKey: ['companies', 'options'], queryFn: () => api.get<Page<AdminCompanyRow>>(`${A}/companies`, { status: 'APPROVED', size: 100 }), staleTime: 60_000 });
}
function useCategories() {
  return useQuery({ queryKey: ['categories'], queryFn: () => api.get<ServiceCategory[]>('/api/v1/public/reference/categories'), staleTime: 3_600_000 });
}

function RuleDialog({ rule, onClose, onSaved }: { rule: CommissionRule | null; onClose: () => void; onSaved: () => void }) {
  const companies = useCompanies();
  const categories = useCategories();
  const [f, setF] = useState({ companyId: rule?.companyId ?? '', categoryId: rule?.categoryId ?? '', percent: rule ? String(rule.percent) : '', active: rule?.active ?? true, validFrom: rule?.validFrom ?? null as string | null, validTo: rule?.validTo ?? null as string | null, note: rule?.note ?? '' });
  const percent = num(f.percent);
  const { m, error, errors, run } = useSubmit(
    () => {
      const body = { companyId: f.companyId || null, categoryId: f.categoryId || null, percent, active: f.active, validFrom: f.validFrom, validTo: f.validTo, note: f.note.trim() || null };
      return rule ? api.put(`${A}/commission/rules/${rule.id}`, body) : api.post(`${A}/commission/rules`, body);
    },
    () => { onSaved(); onClose(); },
  );
  const scopeMissing = !f.companyId && !f.categoryId;
  const valid = percent !== null && percent >= 0 && percent <= 100 && !scopeMissing;
  return (
    <FormDialog title={rule ? 'Qaydanı redaktə et' : 'Yeni komissiya qaydası'} description="Qayda şirkətə, kateqoriyaya və ya ikisinə birlikdə aid ola bilər." onClose={onClose} formId="rule-form" onSubmit={(e) => run(e, valid)} loading={m.isPending} submitLabel="Saxla" error={error}>
      <Field label="Şirkət" error={errors.companyId} helper="Boş qalsa, bütün şirkətlərə aiddir">
        <Select value={f.companyId} onChange={(e) => setF({ ...f, companyId: e.target.value })}>
          <option value="">Bütün şirkətlər</option>
          {companies.data?.items.map((c) => <option key={c.id} value={c.id}>{c.brandName}</option>)}
        </Select>
      </Field>
      <Field label="Kateqoriya" helper="Boş qalsa, bütün kateqoriyalara aiddir">
        <Select value={f.categoryId} onChange={(e) => setF({ ...f, categoryId: e.target.value })}>
          <option value="">Bütün kateqoriyalar</option>
          {categories.data?.filter((c) => c.mode === 'CATALOG').map((c) => <option key={c.id} value={c.id}>{c.nameAz}</option>)}
        </Select>
      </Field>
      {scopeMissing && <Alert tone="info">Şirkət və ya kateqoriyadan ən azı biri seçilməlidir. Ümumi faiz Konfiqurasiyada dəyişdirilir.</Alert>}
      <Field label="Faiz, %" required error={errors.percent}><Input type="number" min={0} max={100} step="0.01" value={f.percent} onChange={(e) => setF({ ...f, percent: e.target.value })} inputMode="decimal" /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Başlayır" helper="Boş qalsa, dərhal"><DatePicker value={f.validFrom} onChange={(v) => setF({ ...f, validFrom: v })} /></Field>
        <Field label="Bitir" helper="Boş qalsa, müddətsiz" error={errors.validTo}><DatePicker value={f.validTo} min={f.validFrom ?? undefined} onChange={(v) => setF({ ...f, validTo: v })} /></Field>
      </div>
      <Field label="Qeyd"><Textarea rows={2} maxLength={300} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
      <Checkbox label="Qayda aktivdir" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} />
    </FormDialog>
  );
}

function Preview() {
  const companies = useCompanies();
  const categories = useCategories();
  const [companyId, setCompanyId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const q = useQuery({
    queryKey: ['commission', 'preview', companyId, categoryId],
    queryFn: () => api.get<{ percent: number; basis: string }>(`${A}/commission/preview`, { companyId, categoryId: categoryId || undefined }),
    enabled: Boolean(companyId),
  });
  return (
    <Card>
      <CardHeader title="Hansı faiz tətbiq olunacaq?" description="Şirkət və kateqoriya seçin, sistem tətbiq edəcəyi faizi göstərsin." />
      <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <Field label="Şirkət"><Select value={companyId} onChange={(e) => setCompanyId(e.target.value)}><option value="">Seçin</option>{companies.data?.items.map((c) => <option key={c.id} value={c.id}>{c.brandName}</option>)}</Select></Field>
        <Field label="Kateqoriya"><Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}><option value="">Bütün kateqoriyalar</option>{categories.data?.filter((c) => c.mode === 'CATALOG').map((c) => <option key={c.id} value={c.id}>{c.nameAz}</option>)}</Select></Field>
        <p className="num text-3xl font-bold text-fg sm:pb-1">{q.data ? `${q.data.percent}%` : '—'}</p>
      </div>
      {q.data && <p className="type-caption mt-2 text-muted">Sıralama: şirkət və kateqoriya, sonra şirkət, sonra kateqoriya, sonra ümumi faiz.</p>}
    </Card>
  );
}

export function RulesPage() {
  const { can } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<CommissionRule | 'new' | null>(null);
  const [deleting, setDeleting] = useState<CommissionRule | null>(null);
  const manage = can('platform.commission.manage');
  const q = useQuery({ queryKey: ['commission', 'rules'], queryFn: () => api.get<CommissionRule[]>(`${A}/commission/rules`) });
  const refresh = () => qc.invalidateQueries({ queryKey: ['commission'] });
  const del = useMutation({
    mutationFn: (r: CommissionRule) => api.delete(`${A}/commission/rules/${r.id}`),
    onSuccess: () => { setDeleting(null); void refresh(); toast.show({ tone: 'success', title: 'Qayda silindi' }); },
    onError: (e) => { setDeleting(null); toast.show({ tone: 'danger', title: 'Silmək alınmadı', description: errorMessage(e) }); },
  });

  const columns: Column<CommissionRule>[] = [
    { key: 'scope', header: 'Aid olduğu', cell: (r) => <div className="min-w-0 py-1.5"><p className="truncate font-semibold text-fg">{r.companyName ?? 'Bütün şirkətlər'}</p><p className="type-caption truncate text-muted">{r.categoryName ?? 'Bütün kateqoriyalar'}</p></div> },
    { key: 'percent', header: 'Faiz', align: 'right', className: 'whitespace-nowrap', cell: (r) => <span className="num font-semibold text-fg">{r.percent}%</span> },
    { key: 'period', header: 'Müddət', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => <span className="text-fg-2">{r.validFrom ? formatDate(r.validFrom) : 'Dərhal'} – {r.validTo ? formatDate(r.validTo) : 'müddətsiz'}</span> },
    { key: 'status', header: 'Status', className: 'whitespace-nowrap', cell: (r) => <StatusPill tone={r.active ? 'success' : 'neutral'} size="sm">{r.active ? 'Aktiv' : 'Deaktiv'}</StatusPill> },
    { key: 'note', header: 'Qeyd', hideOnMobile: true, cell: (r) => <span className="text-fg-2">{r.note ?? '—'}</span> },
    ...(manage ? [{ key: 'act', header: '', align: 'right' as const, className: 'whitespace-nowrap', cell: (r: CommissionRule) => (
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="secondary" iconStart={<Pencil size={14} />} onClick={() => setEditing(r)}>Redaktə</Button>
        <Button size="sm" variant="danger" iconStart={<Trash2 size={14} />} onClick={() => setDeleting(r)}>Sil</Button>
      </div>
    ) }] : []),
  ];

  return (
    <>
      <PageHeader title="Komissiya qaydaları" description="Platformanın şirkətlərdən aldığı komissiya faizi. Qayda olmayanda ümumi faiz tətbiq olunur."
        breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Maliyyə' }, { label: 'Komissiya qaydaları' }]}
        actions={manage ? <Button iconStart={<Plus size={18} />} onClick={() => setEditing('new')}>Yeni qayda</Button> : undefined} />
      <div className="grid gap-6">
        <Preview />
        <Card padded={false} className="overflow-hidden">
          <div className="p-4 md:p-6">
            {q.data && q.data.length === 0 ? <EmptyState compact kind="empty" title="Qayda yoxdur" description="Bütün şirkətlərə ümumi faiz tətbiq olunur. Xüsusi şərt lazımdırsa, qayda əlavə edin." /> : (
              <DataTable caption="Komissiya qaydaları" columns={columns} rows={q.data} rowKey={(r) => r.id} loading={q.isLoading} error={q.isError && !q.data} onRetry={() => void q.refetch()} />
            )}
          </div>
        </Card>
      </div>
      {editing && <RuleDialog rule={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => { void refresh(); toast.show({ tone: 'success', title: 'Qayda saxlanıldı' }); }} />}
      {deleting && <ConfirmDialog open onClose={() => setDeleting(null)} onConfirm={() => del.mutate(deleting)} loading={del.isPending} destructive title="Qayda silinsin?" description="Yeni rezervasiyalar üçün bu qayda tətbiq olunmayacaq. Hesablanmış komissiyalar dəyişmir." confirmLabel="Sil" />}
    </>
  );
}
