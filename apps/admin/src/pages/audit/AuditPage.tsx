import { useQuery } from '@tanstack/react-query';
import { Card, DataTable, DatePicker, Input, PageHeader, Pagination, SearchInput, Toolbar, formatDateTime, useDebounced, type Column } from '@aztrip/ui';
import type { Page } from '@aztrip/api';
import { useState } from 'react';
import { api, A } from '../../lib/api';
import type { AuditRow } from '../../lib/types';

const actorTypes: Record<string, string> = { ADMIN: 'Admin', BUSINESS: 'Şirkət', CUSTOMER: 'Müştəri', SYSTEM: 'Sistem' };

export function AuditPage() {
  const [action, setAction] = useState('');
  const [actor, setActor] = useState('');
  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const dAction = useDebounced(action, 300);
  const dActor = useDebounced(actor, 300);
  const list = useQuery({ queryKey: ['audit', dAction, dActor, from, to, page], queryFn: () => api.get<Page<AuditRow>>(`${A}/audit`, { action: dAction, actor: dActor, from, to, page, size: 20 }), placeholderData: (p) => p });

  const columns: Column<AuditRow>[] = [
    { key: 'time', header: 'Vaxt', className: 'whitespace-nowrap', cell: (r) => <span className="num text-fg-2">{formatDateTime(r.createdAt)}</span> },
    { key: 'actor', header: 'Kim', cell: (r) => <div className="min-w-0 py-1.5"><p className="truncate font-semibold text-fg">{r.actorName ?? 'Sistem'}</p><p className="type-caption truncate text-muted">{r.actorType ? actorTypes[r.actorType] ?? r.actorType : ''}{r.companyName ? `, ${r.companyName}` : ''}</p></div> },
    { key: 'action', header: 'Əməliyyat', cell: (r) => <div className="min-w-0"><p className="num truncate text-fg">{r.action}</p>{r.entityType && <p className="type-caption truncate text-muted">{r.entityType}{r.entityId ? ` · ${r.entityId}` : ''}</p>}</div> },
    { key: 'detail', header: 'Təfərrüat', hideOnMobile: true, cell: (r) => <span className="line-clamp-2 break-words text-fg-2">{r.detail ?? '—'}</span> },
    { key: 'ip', header: 'IP', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => <span className="num text-muted">{r.ip ?? '—'}</span> },
  ];
  const data = list.data;
  return (
    <>
      <PageHeader title="Audit jurnalı" description="Platformada edilən əməliyyatların dəyişməz qeydi." breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Audit jurnalı' }]} />
      <Card padded={false} className="overflow-hidden">
        <div className="p-4 md:p-6">
          <Toolbar>
            <SearchInput value={action} onChange={(v) => { setAction(v); setPage(1); }} placeholder="Əməliyyat, məsələn company.approved" aria-label="Əməliyyat" />
            <Input className="w-52" aria-label="İcra edən" placeholder="İcra edən şəxs" value={actor} onChange={(e) => { setActor(e.target.value); setPage(1); }} />
            <div className="w-44"><DatePicker value={from} onChange={(v) => { setFrom(v); setPage(1); }} placeholder="Başlanğıc" label="Başlanğıc tarix" /></div>
            <div className="w-44"><DatePicker value={to} min={from ?? undefined} onChange={(v) => { setTo(v); setPage(1); }} placeholder="Son tarix" label="Son tarix" /></div>
          </Toolbar>
          <DataTable caption="Audit jurnalı" columns={columns} rows={data?.items} rowKey={(r) => r.id} loading={list.isLoading} error={list.isError && !data} onRetry={() => void list.refetch()} filtered={Boolean(dAction || dActor || from || to)} />
          {data && data.totalElements > 0 && <Pagination page={data.page} totalPages={data.totalPages} total={data.totalElements} size={data.size} onPageChange={setPage} />}
        </div>
      </Card>
    </>
  );
}
