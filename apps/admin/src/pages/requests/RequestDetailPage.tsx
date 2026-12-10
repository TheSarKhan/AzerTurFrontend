import { Hotel, Moon, Check, CalendarClock } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardHeader, DescriptionList, EmptyState, PageHeader, Skeleton, formatDate, formatDateTime, formatMoney, Facts } from '@aztrip/ui';
import { errorMessage } from '@aztrip/api';
import { useParams } from 'react-router';
import { StatusPill } from '../../components/StatusPill';
import { api, A } from '../../lib/api';
import { offerStatusLabels, requestCategoryLabels, requestStatusLabels, requestStatusTone } from '../../lib/labels';
import type { AdminRequestDetail } from '../../lib/types';

const dash = (v: string | number | null | undefined) => (v !== null && v !== undefined && String(v).trim() !== '' ? v : <span className="text-muted">Göstərilməyib</span>);

export function RequestDetailPage() {
  const { id } = useParams();
  const q = useQuery({ queryKey: ['requests', 'detail', id], queryFn: () => api.get<AdminRequestDetail>(`${A}/travel-requests/${id}`), enabled: Boolean(id) });
  const d = q.data;
  if (q.isError && !d) return <EmptyState kind="error" title="Sorğu yüklənmədi" description={errorMessage(q.error)} />;
  if (!d) return <div className="grid gap-4"><Skeleton className="h-16 w-1/2" /><Skeleton className="h-64 w-full" /></div>;
  const r = d.request;
  const guests = [r.adults ? `${r.adults} böyük` : '', r.children ? `${r.children} uşaq` : '', r.infants ? `${r.infants} körpə` : ''].filter(Boolean).join(', ');
  return (
    <>
      <PageHeader title={`${requestCategoryLabels[r.category] ?? r.category}: ${r.destination ?? 'İstiqamət göstərilməyib'}`} description={r.code}
        breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Səyahət sorğuları', to: '/requests' }, { label: r.code }]} />
      <div className="mb-6"><StatusPill tone={requestStatusTone[r.status] ?? 'neutral'}>{requestStatusLabels[r.status] ?? r.status}</StatusPill></div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Sorğu" />
          <DescriptionList items={[
            { label: 'Haradan', value: dash(r.origin) },
            { label: 'Tarix', value: r.dateFrom ? `${formatDate(r.dateFrom)}${r.dateTo ? ` – ${formatDate(r.dateTo)}` : ''}${r.flexibleDays ? ` (±${r.flexibleDays} gün)` : ''}` : dash(null) },
            { label: 'Səyahətçilər', value: dash(guests) },
            { label: 'Büdcə', value: r.budgetMax !== null ? <span className="num">{r.budgetMin !== null ? `${formatMoney(r.budgetMin, r.currency)} – ` : ''}{formatMoney(r.budgetMax, r.currency)}</span> : dash(null) },
            { label: 'Otel', value: dash(r.hotelStarsMin ? `${r.hotelStarsMin}★ və yuxarı` : null) },
            { label: 'Qida', value: dash(r.mealPlan) },
            { label: 'Əlavələr', value: dash(r.extras) },
            { label: 'Qeydlər', value: dash(r.notes) },
            { label: 'Göndərilib', value: formatDateTime(r.createdAt) },
            { label: 'Bitir', value: formatDateTime(r.expiresAt) },
          ]} />
        </Card>
        <Card>
          <CardHeader title="Müştəri" />
          <DescriptionList items={[{ label: 'Ad', value: dash(d.contactName) }, { label: 'Telefon', value: dash(d.contactPhone) }, { label: 'E-poçt', value: dash(d.contactEmail) }]} />
        </Card>
      </div>
      <Card className="mt-6">
        <CardHeader title="Şirkət təklifləri" description={d.offers.length ? `${d.offers.length} təklif` : undefined} />
        {d.offers.length === 0 ? <EmptyState compact kind="empty" title="Hələ təklif yoxdur" /> : (
          <ul className="divide-y divide-line">
            {d.offers.map((o) => (
              <li key={o.id} className="py-4">
                <div className="flex flex-wrap items-center gap-3">
                  <p className="font-semibold text-fg">{o.companyName}</p>
                  <StatusPill size="sm" tone={o.id === d.selectedOfferId ? 'success' : 'neutral'}>{o.id === d.selectedOfferId ? 'Seçilib' : offerStatusLabels[o.status] ?? o.status}</StatusPill>
                  <span className="num ml-auto font-semibold text-fg">{formatMoney(o.price, o.currency)}</span>
                </div>
                <p className="type-p-body mt-1 text-fg">{o.title}</p>
                {o.description && <p className="type-p-body text-fg-2">{o.description}</p>}
                <p className="type-caption mt-1 text-muted"><Facts items={[[Hotel, o.hotelName], [Moon, o.nights ? `${o.nights} gecə` : ''], [Check, o.inclusions], [CalendarClock, o.validUntil ? `${formatDate(o.validUntil)} tarixinə qədər` : '']]} /></p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
