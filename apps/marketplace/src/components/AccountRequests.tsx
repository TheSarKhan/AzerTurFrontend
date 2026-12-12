import { useQuery } from '@tanstack/react-query';
import { CalendarDays, ChevronRight, CircleDot, Hash, Send } from 'lucide-react';
import { Link } from 'react-router';
import { api, ME } from '../lib/api';
import { REQUEST_STATUS, dateLong } from '../lib/format';
import { Loading, Nothing } from '../pages/Account';
import type { MyRequest, Page } from '../lib/types';
import { Facts } from './Facts';

/** Travel requests this account has sent, each leading to the offers it received. */
export function MyRequests() {
  const list = useQuery({ queryKey: ['me', 'requests'], queryFn: () => api.get<Page<MyRequest>>(`${ME}/travel-requests`, { size: 100 }) });
  const items = list.data?.items ?? [];
  return (
    <>
      <div className="me-head">
        <h2>Sorğularım</h2>
        <Link className="me-more" to="/travel-request">Yeni sorğu <ChevronRight size={16} /></Link>
      </div>
      <Loading query={list}>
        {items.length === 0 ? (
          <Nothing image="empty-search" title="Hələ sorğun yoxdur" text="Uyğun tur tapmadınsa, istəyini yaz, şirkətlər sənə təklif göndərsin." to="/travel-request" action="Sorğu göndər" />
        ) : (
          <ul className="me-list">
            {items.map((r) => (
              <li key={r.id}>
                <Link className="me-card me-trip" to={`/account/requests/${r.id}`}>
                  <span className="me-date"><Send size={22} /></span>
                  <span className="me-trip-info">
                    <strong>{r.destination ? `${r.destination}: ` : ''}{r.category}</strong>
                    <small><Facts items={[[Hash, r.code], [CalendarDays, dateLong(r.createdAt.slice(0, 10))], [CircleDot, REQUEST_STATUS[r.status] ?? r.status]]} /></small>
                    <span className={`pill ${r.offers > 0 ? 'good' : 'warn'}`}>{r.offers > 0 ? `${r.offers} təklif` : 'Təklif gözlənilir'}</span>
                  </span>
                  <ChevronRight className="me-chevron" size={20} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Loading>
    </>
  );
}
