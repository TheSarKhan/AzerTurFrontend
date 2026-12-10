import { UserRound, Clock } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, CardHeader, Checkbox, DescriptionList, EmptyState, Field, PageHeader, Select, Skeleton, Textarea, formatDateTime, useToast, Facts } from '@aztrip/ui';
import { errorMessage } from '@aztrip/api';
import { useState } from 'react';
import { useParams } from 'react-router';
import { useAuth } from '../../auth/AuthProvider';
import { StatusPill } from '../../components/StatusPill';
import { api, A } from '../../lib/api';
import { requesterTypeLabels, ticketCategoryLabels, ticketStatusLabels, ticketStatusTone } from '../../lib/labels';
import type { TicketDetail } from '../../lib/types';

const authorLabels: Record<string, string> = { REQUESTER: 'Müraciət edən', ADMIN: 'AzTrip komandası', SYSTEM: 'Sistem' };

export function TicketPage() {
  const { id } = useParams();
  const { me, can } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const [body, setBody] = useState('');
  const [internal, setInternal] = useState(false);
  const manage = can('platform.support.manage');

  const q = useQuery({ queryKey: ['support', 'detail', id], queryFn: () => api.get<TicketDetail>(`${A}/support/${id}`), enabled: Boolean(id) });
  const update = (d: TicketDetail) => { qc.setQueryData(['support', 'detail', id], d); void qc.invalidateQueries({ queryKey: ['support', 'list'] }); void qc.invalidateQueries({ queryKey: ['dashboard'] }); };
  const fail = (e: unknown) => toast.show({ tone: 'danger', title: 'Əməliyyat alınmadı', description: errorMessage(e) });

  const reply = useMutation({
    mutationFn: () => api.post<TicketDetail>(`${A}/support/${id}/messages`, { body: body.trim(), internal }),
    onSuccess: (d) => { update(d); setBody(''); setInternal(false); toast.show({ tone: 'success', title: internal ? 'Daxili qeyd əlavə edildi' : 'Cavab göndərildi' }); },
    onError: fail,
  });
  const setStatus = useMutation({ mutationFn: (status: string) => api.put<TicketDetail>(`${A}/support/${id}/status`, { status }), onSuccess: update, onError: fail });
  const assign = useMutation({ mutationFn: (adminUserId: string | null) => api.put<TicketDetail>(`${A}/support/${id}/assignee`, { adminUserId }), onSuccess: update, onError: fail });

  const d = q.data;
  if (q.isError && !d) return <EmptyState kind="error" title="Müraciət yüklənmədi" description={errorMessage(q.error)} />;
  if (!d) return <div className="grid gap-4"><Skeleton className="h-16 w-1/2" /><Skeleton className="h-64 w-full" /></div>;
  const t = d.ticket;
  const closed = t.status === 'CLOSED';
  const mine = me?.user.id;

  return (
    <>
      <PageHeader title={t.subject} description={t.code} breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Dəstək', to: '/support' }, { label: t.code }]} />
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <StatusPill tone={ticketStatusTone[t.status] ?? 'neutral'}>{ticketStatusLabels[t.status] ?? t.status}</StatusPill>
        {manage && (
          <>
            <Select className="w-64" aria-label="Status" value={t.status} onChange={(e) => setStatus.mutate(e.target.value)} disabled={setStatus.isPending}>
              {Object.entries(ticketStatusLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
            {mine && (t.assignedName ? <Button size="sm" variant="secondary" loading={assign.isPending} onClick={() => assign.mutate(null)}>Təyinatı götür</Button> : <Button size="sm" variant="secondary" loading={assign.isPending} onClick={() => assign.mutate(mine)}>Mənə təyin et</Button>)}
          </>
        )}
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader title="Yazışma" />
          <ul className="grid gap-3">
            {d.messages.map((m) => (
              <li key={m.id} className={`rounded-card border p-4 ${m.internal ? 'border-[#FDE68A] bg-[#FFFBEB]' : m.authorType === 'ADMIN' ? 'border-[#FED7AA] bg-[#FFF7ED]' : 'border-line bg-white'}`}>
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <p className="font-semibold text-fg">{m.authorName}</p>
                  <span className="type-caption text-muted"><Facts items={[[UserRound, authorLabels[m.authorType] ?? m.authorType], [Clock, formatDateTime(m.createdAt)]]} /></span>
                  {m.internal && <StatusPill tone="warning" size="sm">Daxili qeyd</StatusPill>}
                </div>
                <p className="type-p-body mt-1 whitespace-pre-line text-fg">{m.body}</p>
              </li>
            ))}
          </ul>
          {manage && (closed ? <Alert tone="info" className="mt-4">Müraciət bağlanıb. Cavab yazmaq üçün əvvəlcə statusu dəyişin.</Alert> : (
            <form className="mt-5 grid gap-3" onSubmit={(e) => { e.preventDefault(); if (body.trim()) reply.mutate(); }}>
              <Field label="Cavab"><Textarea rows={4} maxLength={5000} value={body} onChange={(e) => setBody(e.target.value)} /></Field>
              <Checkbox label="Daxili qeyd (müraciət sahibinə göstərilmir)" checked={internal} onChange={(e) => setInternal(e.target.checked)} />
              <div className="flex justify-end"><Button type="submit" loading={reply.isPending} disabled={!body.trim()}>{internal ? 'Qeydi əlavə et' : 'Cavabı göndər'}</Button></div>
            </form>
          ))}
        </Card>
        <Card>
          <CardHeader title="Məlumat" />
          <DescriptionList items={[
            { label: 'Müraciət edən', value: `${t.name} (${requesterTypeLabels[t.requesterType] ?? t.requesterType})` },
            { label: 'E-poçt', value: d.email ?? <span className="text-muted">Göstərilməyib</span> },
            { label: 'Telefon', value: d.phone ?? <span className="text-muted">Göstərilməyib</span> },
            { label: 'Şirkət', value: t.companyName ?? <span className="text-muted">—</span> },
            { label: 'Rezervasiya', value: d.bookingCode ?? <span className="text-muted">—</span> },
            { label: 'Kateqoriya', value: ticketCategoryLabels[t.category] ?? t.category },
            { label: 'Məsul', value: t.assignedName ?? <span className="text-muted">Təyin edilməyib</span> },
            { label: 'Yaradılıb', value: formatDateTime(t.createdAt) },
          ]} />
        </Card>
      </div>
    </>
  );
}
