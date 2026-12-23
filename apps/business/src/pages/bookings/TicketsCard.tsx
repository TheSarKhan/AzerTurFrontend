import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Skeleton, formatDateTime, useToast } from '@aztrip/ui';
import { errorMessage } from '@aztrip/api';
import { Copy, Mail, QrCode, ScanLine, Undo2, Ban } from 'lucide-react';
import { Link } from 'react-router';
import { useAuth } from '../../auth/AuthProvider';
import { api, B } from '../../lib/api';

export type TicketItem = { id: string; code: string; seq: number; holderName: string | null; status: 'ISSUED' | 'USED' | 'VOID'; usedAt: string | null };
type TicketList = { tickets: TicketItem[]; used: number; active: number; key: string | null; link: string | null };

const STATUS = { ISSUED: 'İşlək', USED: 'Daxil olub', VOID: 'Ləğv edilib' } as const;

/** The booking's QR tickets: how many came in, and the actions to send, copy the link, void or undo a scan. */
export function TicketsCard({ bookingId, status, hasEmail }: { bookingId: string; status: string; hasEmail: boolean }) {
  const { can } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();
  const key = ['tickets', bookingId];
  const q = useQuery({ queryKey: key, queryFn: () => api.get<TicketList>(`${B}/tickets/booking/${bookingId}`) });
  const refresh = (next?: TicketList) => (next ? qc.setQueryData(key, next) : qc.invalidateQueries({ queryKey: key }));
  const fail = (e: unknown) => toast.show({ tone: 'danger', title: errorMessage(e) });
  const issue = useMutation({ mutationFn: () => api.post<TicketList>(`${B}/tickets/booking/${bookingId}/issue`), onSuccess: (x) => { refresh(x); toast.show({ tone: 'success', title: 'Biletlər yaradıldı' }); }, onError: fail });
  const send = useMutation({ mutationFn: () => api.post(`${B}/tickets/booking/${bookingId}/send`), onSuccess: () => toast.show({ tone: 'success', title: 'Biletlər e-poçta göndərilir' }), onError: fail });
  const act = useMutation({ mutationFn: (a: { id: string; op: 'void' | 'undo' }) => api.post(`${B}/tickets/${a.id}/${a.op}`), onSuccess: () => void refresh(), onError: fail });

  const live = ['CONFIRMED', 'IN_PROGRESS', 'COMPLETED'].includes(status);
  const manage = can('tickets.manage');
  if (!live && !q.data?.tickets.length) return null;
  const d = q.data;
  const copy = async () => {
    if (!d?.link) return;
    try {
      await navigator.clipboard.writeText(d.link);
      toast.show({ tone: 'success', title: 'Link köçürüldü' });
    } catch {
      toast.show({ tone: 'danger', title: 'Link köçürülmədi' });
    }
  };
  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-[#FFEDD5] text-[#C2410C] [&>svg]:size-5" aria-hidden="true"><QrCode /></span>
        <div className="min-w-0 flex-1 basis-40">
          <h2 className="type-p-card text-fg">QR biletlər</h2>
          <p className="type-p-body text-fg-2">{d && d.active > 0 ? `${d.used} nəfər daxil olub, ${d.active} biletdən` : 'Bilet hələ yaradılmayıb'}</p>
        </div>
      </div>
      {q.isLoading && <Skeleton className="h-16" />}
      {q.isError && <p className="text-sm text-danger">{errorMessage(q.error)}</p>}
      {d && d.tickets.length === 0 && manage && live && <Button size="sm" loading={issue.isPending} onClick={() => issue.mutate()}>Biletləri yarat</Button>}
      {d && d.tickets.length > 0 && (
        <>
          <div className="mb-3 flex flex-wrap gap-2">
            {manage && hasEmail && <Button size="sm" variant="secondary" iconStart={<Mail size={16} />} loading={send.isPending} onClick={() => send.mutate()}>E-poçta göndər</Button>}
            {d.link && <Button size="sm" variant="secondary" iconStart={<Copy size={16} />} onClick={() => void copy()}>Linki köçür</Button>}
            {can('tickets.scan') && <Link to="/scan" className="inline-flex"><Button size="sm" variant="secondary" iconStart={<ScanLine size={16} />}>Skaner</Button></Link>}
          </div>
          <ul className="max-h-72 divide-y divide-line overflow-auto rounded-control border border-line text-sm">
            {d.tickets.map((t) => (
              <li key={t.id} className="flex items-center gap-2 px-3 py-2">
                <span className="min-w-0 flex-1 truncate text-fg">{t.holderName || `Bilet ${t.seq}`}</span>
                <span className={t.status === 'USED' ? 'text-[#166534]' : t.status === 'VOID' ? 'text-danger' : 'text-fg-2'} title={t.usedAt ? formatDateTime(t.usedAt) : undefined}>{STATUS[t.status]}</span>
                {manage && t.status === 'USED' && <button className="text-muted hover:text-fg" aria-label="Skanı geri qaytar" title="Skanı geri qaytar" onClick={() => act.mutate({ id: t.id, op: 'undo' })}><Undo2 size={16} /></button>}
                {manage && t.status === 'ISSUED' && <button className="text-muted hover:text-danger" aria-label="Bileti ləğv et" title="Bileti ləğv et" onClick={() => act.mutate({ id: t.id, op: 'void' })}><Ban size={16} /></button>}
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}
