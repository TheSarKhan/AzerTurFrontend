import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { api, ME } from '../lib/api';
import { dateTime } from '../lib/format';
import { Loading, Nothing } from '../pages/Account';
import type { Page } from '../lib/types';

interface Note { id: string; type: string; title: string; body: string | null; link: string | null; read: boolean; createdAt: string }

/** Unread count, refreshed while the page is open. */
export function useUnread() {
  const { me } = useAuth();
  const q = useQuery({ queryKey: ['me', 'notifications', 'unread'], queryFn: () => api.get<{ unread: number }>(`${ME}/notifications/unread-count`), enabled: !!me, refetchInterval: 60_000 });
  return q.data?.unread ?? 0;
}

export function NotificationBell() {
  const unread = useUnread();
  return (
    <Link className="header-icon" to="/account?view=notifications" aria-label={unread ? `Bildirişlər, ${unread} oxunmamış` : 'Bildirişlər'} title="Bildirişlər">
      <Bell size={21} />
      {unread > 0 && <span>{unread > 9 ? '9+' : unread}</span>}
    </Link>
  );
}

export function Notifications() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ['me', 'notifications', 'list'], queryFn: () => api.get<Page<Note>>(`${ME}/notifications`, { size: 50 }), refetchInterval: 60_000 });
  const refresh = () => qc.invalidateQueries({ queryKey: ['me', 'notifications'] });
  const open = useMutation({
    mutationFn: async (n: Note) => {
      if (!n.read) await api.post(`${ME}/notifications/${n.id}/read`);
    },
    onSettled: async (_data, _error, n) => {
      await refresh();
      // only our own pages: a link never leaves the site
      if (n.link?.startsWith('/') && !n.link.startsWith('//')) nav(n.link);
    },
  });
  const readAll = useMutation({ mutationFn: () => api.post(`${ME}/notifications/read-all`), onSuccess: refresh });
  const items = list.data?.items ?? [];

  return (
    <>
      <div className="me-head">
        <h2>Bildirişlər</h2>
        {items.some((n) => !n.read) && <button type="button" className="me-link" disabled={readAll.isPending} onClick={() => readAll.mutate()}>Hamısını oxunmuş et</button>}
      </div>
      <Loading query={list}>
        {items.length === 0 ? (
          <Nothing image="empty-bookings" title="Hələ bildiriş yoxdur" text="Rezervasiyan təsdiqlənəndə və ya yeni təklif gələndə burada görəcəksən." to="/tours" action="Tur tap" />
        ) : (
          <ul className="me-list">
            {items.map((n) => (
              <li key={n.id}>
                <button type="button" className={'me-card me-note' + (n.read ? '' : ' unread')} onClick={() => open.mutate(n)}>
                  <Bell size={18} aria-hidden="true" />
                  <span>
                    <strong>{n.title}</strong>
                    {n.body && <small>{n.body}</small>}
                    <em>{dateTime(n.createdAt)}</em>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Loading>
    </>
  );
}
