import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, Checkbox, DataTable, EmptyState, Field, Input, PageHeader, Select, Textarea, formatDateTime, useToast, type Column } from '@aztrip/ui';
import { Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { FormDialog, num, useSubmit } from '../../components/FormDialog';
import { StatusPill } from '../../components/StatusPill';
import { api, A } from '../../lib/api';
import { localeLabels, pageKindLabels } from '../../lib/labels';
import type { ContentPage } from '../../lib/types';

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function PageDialog({ page, onClose, onSaved }: { page: ContentPage | null; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({ kind: page?.kind ?? 'INFO', slug: page?.slug ?? '', locale: page?.locale ?? 'az', title: page?.title ?? '', body: page?.body ?? '', position: String(page?.position ?? 0), published: page?.published ?? false });
  const position = num(f.position);
  const { m, error, errors, run } = useSubmit(
    () => {
      const body = { kind: f.kind, slug: f.slug.trim(), locale: f.locale, title: f.title.trim(), body: f.body, position: position ?? 0, published: f.published };
      return page ? api.put(`${A}/content/pages/${page.id}`, body) : api.post(`${A}/content/pages`, body);
    },
    () => { onSaved(); onClose(); },
  );
  const slugOk = SLUG.test(f.slug.trim());
  const valid = Boolean(f.title.trim()) && slugOk && position !== null;
  return (
    <FormDialog title={page ? 'Səhifəni redaktə et' : 'Yeni səhifə'} description={page ? 'Növ, ünvan və dil yaradıldıqdan sonra dəyişmir.' : undefined} size="lg" onClose={onClose} formId="page-form" onSubmit={(e) => run(e, valid)} loading={m.isPending} submitLabel="Saxla" error={error}>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Növ"><Select value={f.kind} disabled={Boolean(page)} onChange={(e) => setF({ ...f, kind: e.target.value as ContentPage['kind'] })}>{Object.entries(pageKindLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
        <Field label="Dil"><Select value={f.locale} disabled={Boolean(page)} onChange={(e) => setF({ ...f, locale: e.target.value })}>{Object.entries(localeLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
        <Field label="Sıra" error={errors.position}><Input type="number" min={0} value={f.position} onChange={(e) => setF({ ...f, position: e.target.value })} /></Field>
      </div>
      <Field label="Ünvan (slug)" required error={errors.slug ?? (f.slug && !slugOk ? 'Yalnız kiçik latın hərfləri, rəqəm və tire' : undefined)} helper="Məsələn, terms və ya privacy-policy">
        <Input value={f.slug} maxLength={80} readOnly={Boolean(page)} onChange={(e) => setF({ ...f, slug: e.target.value.toLowerCase() })} />
      </Field>
      <Field label="Başlıq" required error={errors.title}><Input value={f.title} maxLength={200} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
      <Field label="Mətn" error={errors.body} helper="Abzaslar boş sətirlə ayrılır"><Textarea rows={12} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></Field>
      <Checkbox label="Saytda dərc edilsin" checked={f.published} onChange={(e) => setF({ ...f, published: e.target.checked })} />
    </FormDialog>
  );
}

export function PagesPage() {
  const toast = useToast();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<ContentPage | 'new' | null>(null);
  const [locale, setLocale] = useState('');
  const q = useQuery({ queryKey: ['content', 'pages'], queryFn: () => api.get<ContentPage[]>(`${A}/content/pages`) });
  const rows = q.data?.filter((p) => !locale || p.locale === locale);

  const columns: Column<ContentPage>[] = [
    { key: 'title', header: 'Səhifə', cell: (p) => <div className="min-w-0 py-1.5"><p className="truncate font-semibold text-fg">{p.title}</p><p className="type-caption truncate text-muted">/{p.slug}</p></div> },
    { key: 'kind', header: 'Növ', hideOnMobile: true, className: 'whitespace-nowrap', cell: (p) => <span className="text-fg-2">{pageKindLabels[p.kind] ?? p.kind}</span> },
    { key: 'locale', header: 'Dil', hideOnMobile: true, className: 'whitespace-nowrap', cell: (p) => <span className="text-fg-2">{localeLabels[p.locale] ?? p.locale}</span> },
    { key: 'status', header: 'Status', className: 'whitespace-nowrap', cell: (p) => <StatusPill tone={p.published ? 'success' : 'neutral'} size="sm">{p.published ? 'Dərc edilib' : 'Qaralama'}</StatusPill> },
    { key: 'updated', header: 'Yenilənib', hideOnMobile: true, className: 'whitespace-nowrap', cell: (p) => <span className="text-fg-2">{formatDateTime(p.updatedAt)}</span> },
    { key: 'act', header: '', align: 'right', className: 'whitespace-nowrap', cell: (p) => <Button size="sm" variant="secondary" iconStart={<Pencil size={14} />} onClick={() => setEditing(p)}>Redaktə</Button> },
  ];
  return (
    <>
      <PageHeader title="Səhifələr" description="Şərtlər, məxfilik siyasəti və digər məlumat səhifələri." breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Məzmun' }, { label: 'Səhifələr' }]}
        actions={<Button iconStart={<Plus size={18} />} onClick={() => setEditing('new')}>Yeni səhifə</Button>} />
      <Alert tone="info" title="Hüquqi mətnlər">Şərtlər və məxfilik mətnləri dərc edilməzdən əvvəl hüquqşünas tərəfindən yoxlanmalıdır.</Alert>
      <Card padded={false} className="mt-6 overflow-hidden">
        <div className="p-4 md:p-6">
          <div className="mb-4 w-52">
            <Select aria-label="Dil" value={locale} onChange={(e) => setLocale(e.target.value)}><option value="">Bütün dillər</option>{Object.entries(localeLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
          </div>
          {rows && rows.length === 0 && !locale ? <EmptyState compact kind="empty" title="Səhifə yoxdur" description="İlk səhifəni əlavə edin." /> : (
            <DataTable caption="Səhifələr" columns={columns} rows={rows} rowKey={(p) => p.id} loading={q.isLoading} error={q.isError && !q.data} onRetry={() => void q.refetch()} filtered={Boolean(locale)} />
          )}
        </div>
      </Card>
      {editing && <PageDialog page={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => { void qc.invalidateQueries({ queryKey: ['content'] }); toast.show({ tone: 'success', title: 'Səhifə saxlanıldı' }); }} />}
    </>
  );
}
