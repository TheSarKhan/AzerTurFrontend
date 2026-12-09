import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Checkbox, ConfirmDialog, DataTable, EmptyState, Field, Input, PageHeader, Select, Textarea, useToast, type Column } from '@aztrip/ui';
import { errorMessage } from '@aztrip/api';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { FormDialog, num, useSubmit } from '../../components/FormDialog';
import { StatusPill } from '../../components/StatusPill';
import { api, A } from '../../lib/api';
import { faqAudienceLabels, localeLabels } from '../../lib/labels';
import type { FaqItem } from '../../lib/types';

function FaqDialog({ item, onClose, onSaved }: { item: FaqItem | null; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({ locale: item?.locale ?? 'az', audience: item?.audience ?? 'GENERAL', question: item?.question ?? '', answer: item?.answer ?? '', position: String(item?.position ?? 0), published: item?.published ?? true });
  const position = num(f.position);
  const { m, error, errors, run } = useSubmit(
    () => {
      const body = { locale: f.locale, audience: f.audience, question: f.question.trim(), answer: f.answer.trim(), position: position ?? 0, published: f.published };
      return item ? api.put(`${A}/content/faq/${item.id}`, body) : api.post(`${A}/content/faq`, body);
    },
    () => { onSaved(); onClose(); },
  );
  const valid = Boolean(f.question.trim() && f.answer.trim()) && position !== null;
  return (
    <FormDialog title={item ? 'Sualı redaktə et' : 'Yeni sual'} size="lg" onClose={onClose} formId="faq-form" onSubmit={(e) => run(e, valid)} loading={m.isPending} submitLabel="Saxla" error={error}>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Dil"><Select value={f.locale} onChange={(e) => setF({ ...f, locale: e.target.value })}>{Object.entries(localeLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
        <Field label="Kim üçün"><Select value={f.audience} onChange={(e) => setF({ ...f, audience: e.target.value as FaqItem['audience'] })}>{Object.entries(faqAudienceLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
        <Field label="Sıra" error={errors.position}><Input type="number" min={0} value={f.position} onChange={(e) => setF({ ...f, position: e.target.value })} /></Field>
      </div>
      <Field label="Sual" required error={errors.question}><Input value={f.question} maxLength={300} onChange={(e) => setF({ ...f, question: e.target.value })} autoFocus /></Field>
      <Field label="Cavab" required error={errors.answer}><Textarea rows={7} maxLength={10000} value={f.answer} onChange={(e) => setF({ ...f, answer: e.target.value })} /></Field>
      <Checkbox label="Saytda göstərilsin" checked={f.published} onChange={(e) => setF({ ...f, published: e.target.checked })} />
    </FormDialog>
  );
}

export function FaqPage() {
  const toast = useToast();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<FaqItem | 'new' | null>(null);
  const [deleting, setDeleting] = useState<FaqItem | null>(null);
  const [locale, setLocale] = useState('');
  const [audience, setAudience] = useState('');
  const q = useQuery({ queryKey: ['content', 'faq'], queryFn: () => api.get<FaqItem[]>(`${A}/content/faq`) });
  const rows = q.data?.filter((x) => (!locale || x.locale === locale) && (!audience || x.audience === audience));
  const refresh = () => qc.invalidateQueries({ queryKey: ['content'] });
  const del = useMutation({
    mutationFn: (x: FaqItem) => api.delete(`${A}/content/faq/${x.id}`),
    onSuccess: () => { setDeleting(null); void refresh(); toast.show({ tone: 'success', title: 'Sual silindi' }); },
    onError: (e) => { setDeleting(null); toast.show({ tone: 'danger', title: 'Silmək alınmadı', description: errorMessage(e) }); },
  });

  const columns: Column<FaqItem>[] = [
    { key: 'q', header: 'Sual', cell: (x) => <div className="min-w-0 py-1.5"><p className="font-semibold text-fg">{x.question}</p><p className="type-caption line-clamp-2 text-muted">{x.answer}</p></div> },
    { key: 'aud', header: 'Kim üçün', hideOnMobile: true, className: 'whitespace-nowrap', cell: (x) => <span className="text-fg-2">{faqAudienceLabels[x.audience] ?? x.audience}</span> },
    { key: 'loc', header: 'Dil', hideOnMobile: true, className: 'whitespace-nowrap', cell: (x) => <span className="text-fg-2">{localeLabels[x.locale] ?? x.locale}</span> },
    { key: 'pos', header: 'Sıra', align: 'right', hideOnMobile: true, cell: (x) => <span className="num text-fg-2">{x.position}</span> },
    { key: 'st', header: 'Status', className: 'whitespace-nowrap', cell: (x) => <StatusPill tone={x.published ? 'success' : 'neutral'} size="sm">{x.published ? 'Göstərilir' : 'Gizlidir'}</StatusPill> },
    { key: 'act', header: '', align: 'right', className: 'whitespace-nowrap', cell: (x) => (
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="secondary" iconStart={<Pencil size={14} />} onClick={() => setEditing(x)}>Redaktə</Button>
        <Button size="sm" variant="danger" iconStart={<Trash2 size={14} />} onClick={() => setDeleting(x)}>Sil</Button>
      </div>
    ) },
  ];
  return (
    <>
      <PageHeader title="Tez-tez verilən suallar" description="Saytda və şirkət panelində göstərilən suallar." breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Məzmun' }, { label: 'FAQ' }]}
        actions={<Button iconStart={<Plus size={18} />} onClick={() => setEditing('new')}>Yeni sual</Button>} />
      <Card padded={false} className="overflow-hidden">
        <div className="p-4 md:p-6">
          <div className="mb-4 flex flex-wrap gap-3">
            <div className="w-52"><Select aria-label="Dil" value={locale} onChange={(e) => setLocale(e.target.value)}><option value="">Bütün dillər</option>{Object.entries(localeLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></div>
            <div className="w-52"><Select aria-label="Kim üçün" value={audience} onChange={(e) => setAudience(e.target.value)}><option value="">Hamısı</option>{Object.entries(faqAudienceLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></div>
          </div>
          {q.data && q.data.length === 0 ? <EmptyState compact kind="empty" title="Sual yoxdur" description="İlk sualı əlavə edin." /> : (
            <DataTable caption="Suallar" columns={columns} rows={rows} rowKey={(x) => x.id} loading={q.isLoading} error={q.isError && !q.data} onRetry={() => void q.refetch()} filtered={Boolean(locale || audience)} />
          )}
        </div>
      </Card>
      {editing && <FaqDialog item={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => { void refresh(); toast.show({ tone: 'success', title: 'Sual saxlanıldı' }); }} />}
      {deleting && <ConfirmDialog open onClose={() => setDeleting(null)} onConfirm={() => del.mutate(deleting)} loading={del.isPending} destructive title="Sual silinsin?" description="Sual saytdan və şirkət panelindən silinir. Gizlətmək üçün redaktə edib “Saytda göstərilsin” işarəsini götürün." confirmLabel="Sil" />}
    </>
  );
}
