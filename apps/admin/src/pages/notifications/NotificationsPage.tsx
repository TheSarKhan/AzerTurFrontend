import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Checkbox, EmptyState, PageHeader, Pagination, Skeleton, formatDateTime, useToast } from '@aztrip/ui';
import type { Notification, Page } from '@aztrip/api';
import { errorMessage } from '@aztrip/api';
import { CheckCheck } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { api, A } from '../../lib/api';
import { notificationIcon, notificationTarget } from '../../lib/notify';

export function useOpenNotification() {
  const qc = useQueryClient();
  const nav = useNavigate();
  const read = useMutation({ mutationFn: (id: string) => api.post(`${A}/notifications/${id}/read`), onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }) });
  return (n: Notification, after?: () => void) => {
    if (!n.read) read.mutate(n.id);
    const to = notificationTarget(n.link);
    after?.();
    if (to) nav(to);
  };
}

export function NotificationsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const open = useOpenNotification();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const list = useQuery({
    queryKey: ['notifications', 'page', unreadOnly, page],
    queryFn: () => api.get<Page<Notification>>(`${A}/notifications`, { unread: unreadOnly || undefined, page, size: 20 }),
    placeholderData: (p) => p,
  });
  const readAll = useMutation({
    mutationFn: () => api.post(`${A}/notifications/read-all`),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['notifications'] }); toast.show({ tone: 'success', title: 'Bütün bildirişlər oxunmuş edildi' }); },
    onError: (e) => toast.show({ tone: 'danger', title: errorMessage(e) }),
  });
  const data = list.data;
  const unreadOnPage = data?.items.filter((n) => !n.read).length ?? 0;

  return (
    <>
      <PageHeader
        title="Bildirişlər"
        description="Yeni şirkətlər, elanlar və dəstək müraciətləri."
        breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Bildirişlər' }]}
        actions={<Button variant="secondary" iconStart={<CheckCheck size={18} />} loading={readAll.isPending} disabled={unreadOnPage === 0} onClick={() => readAll.mutate()}>Hamısını oxunmuş et</Button>}
      />
      <Card padded={false} className="overflow-hidden">
        <div className="border-b border-line px-4 py-3 md:px-6"><Checkbox label="Yalnız oxunmamışlar" checked={unreadOnly} onChange={(e) => { setUnreadOnly(e.target.checked); setPage(1); }} /></div>
        {list.isLoading ? <div className="flex flex-col gap-3 p-6"><Skeleton className="h-14" /><Skeleton className="h-14" /><Skeleton className="h-14" /></div> : list.isError && !data ? (
          <EmptyState kind="error" description={errorMessage(list.error)} action={<Button variant="secondary" onClick={() => void list.refetch()}>Yenidən yüklə</Button>} />
        ) : !data || data.items.length === 0 ? (
          <EmptyState compact title={unreadOnly ? 'Oxunmamış bildiriş yoxdur' : 'Bildiriş yoxdur'} description="Yoxlama gözləyən şirkət, elan və dəstək müraciətləri burada görünəcək." />
        ) : (
          <ul className="divide-y divide-line border-t border-line">
            {data.items.map((n) => {
              const Icon = notificationIcon(n.type);
              const clickable = Boolean(notificationTarget(n.link)) || !n.read;
              return (
                <li key={n.id}>
                  <button type="button" onClick={() => open(n)} disabled={!clickable} className="flex w-full items-start gap-4 px-4 py-4 text-left hover:bg-page-alt/60 disabled:cursor-default disabled:hover:bg-transparent md:px-6">
                    <span className={`flex size-10 shrink-0 items-center justify-center rounded-control ${n.read ? 'bg-page-alt text-muted' : 'bg-[#FFEDD5] text-[#C2410C]'}`} aria-hidden="true"><Icon size={20} /></span>
                    <span className="min-w-0 flex-1">
                      <span className={`type-p-body block ${n.read ? 'text-fg-2' : 'font-semibold text-fg'}`}>{n.title}</span>
                      {n.body && <span className="type-p-body block text-fg-2">{n.body}</span>}
                      <span className="type-caption mt-1 block text-muted">{formatDateTime(n.createdAt)}</span>
                    </span>
                    {!n.read && <span className="mt-2 size-2.5 shrink-0 rounded-full bg-primary" role="img" aria-label="Oxunmamış" />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {data && data.totalPages > 1 && <div className="border-t border-line p-4 md:px-6"><Pagination page={data.page} totalPages={data.totalPages} total={data.totalElements} size={data.size} onPageChange={setPage} /></div>}
      </Card>
    </>
  );
}
