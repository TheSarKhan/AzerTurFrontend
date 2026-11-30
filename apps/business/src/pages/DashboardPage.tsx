import { useMutation, useQuery } from '@tanstack/react-query';
import { Alert, BarChart, Button, Card, CardHeader, EmptyState, KpiCard, PageHeader, SegmentedControl, ShareBars, Skeleton, formatDate, formatDateTime, formatMoney, formatNumber, useToast } from '@aztrip/ui';
import type { Dashboard, Money } from '@aztrip/api';
import { errorMessage } from '@aztrip/api';
import { useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { api, B } from '../lib/api';
import { activityLabels, companyStatusLabels, sourceLabels } from '../lib/labels';

function isoDaysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** One line per currency; totals are never converted between currencies. */
function MoneyStack({ items }: { items: Money[] | undefined }) {
  if (!items || items.length === 0) return <span>{formatMoney(0, 'AZN')}</span>;
  const [first, ...rest] = items;
  return (
    <span className="flex flex-col">
      <span>{formatMoney(first!.amount, first!.currency)}</span>
      {rest.map((m) => (
        <span key={m.currency} className="num text-xl font-semibold leading-7 text-fg-2">{formatMoney(m.amount, m.currency)}</span>
      ))}
    </span>
  );
}

const statusExplain: Record<string, string> = {
  DRAFT: 'Qeydiyyat tamamlanmayıb. Sənədləri, bank hesabını və xidmət kateqoriyalarını əlavə edib yoxlamaya göndərin. Təsdiqə qədər elan yayımlamaq mümkün deyil.',
  PENDING_REVIEW: 'Qeydiyyatınız yoxlama növbəsindədir. Nəticə e-poçtla və bildirişlə gələcək.',
  UNDER_REVIEW: 'Qeydiyyatınız hazırda yoxlanılır.',
  REVISION_REQUIRED: 'Yoxlama zamanı düzəliş tələb olundu. Qeydiyyat məlumatlarını düzəldib yenidən göndərin.',
  REJECTED: 'Qeydiyyat rədd edilib. Səbəb üçün dəstək ilə əlaqə saxlayın.',
  SUSPENDED: 'Şirkət hesabı müvəqqəti dayandırılıb. Elanlar marketplace-də görünmür.',
};

export function DashboardPage() {
  const { me, reload } = useAuth();
  const toast = useToast();
  const [days, setDays] = useState<'7' | '30' | '90'>('30');
  const q = useQuery({
    queryKey: ['dashboard', days],
    queryFn: () => api.get<Dashboard>(`${B}/dashboard`, { from: isoDaysAgo(Number(days) - 1), to: isoDaysAgo(0) }),
  });
  const resend = useMutation({
    mutationFn: () => api.post(`${B}/auth/resend-verification`),
    onSuccess: () => toast.show({ title: 'Təsdiq məktubu göndərildi', tone: 'success' }),
    onError: (e) => toast.show({ title: errorMessage(e), tone: 'danger' }),
  });
  const d = q.data;
  const company = me?.company;

  return (
    <>
      <PageHeader
        title="İdarə paneli"
        description={company ? `${company.name}: seçilmiş dövrün göstəriciləri` : undefined}
        actions={
          <SegmentedControl
            label="Dövr"
            value={days}
            onChange={setDays}
            options={[
              { value: '7', label: '7 gün' },
              { value: '30', label: '30 gün' },
              { value: '90', label: '90 gün' },
            ]}
          />
        }
      />

      <div className="mb-6 flex flex-col gap-3 empty:hidden">
        {me && !me.user.emailVerified && (
          <Alert tone="warning" title="E-poçt ünvanı təsdiqlənməyib" action={<Button size="sm" variant="secondary" loading={resend.isPending} onClick={() => resend.mutate()}>Məktubu yenidən göndər</Button>}>
            Şirkət qeydiyyatını yoxlamaya göndərmək üçün e-poçtunuzu təsdiqləyin.
          </Alert>
        )}
        {company && company.status !== 'APPROVED' && (
          <Alert tone={company.status === 'REJECTED' || company.status === 'SUSPENDED' ? 'danger' : 'info'} title={`Şirkət statusu: ${companyStatusLabels[company.status] ?? company.status}`} action={<Button size="sm" variant="tertiary" onClick={() => void reload()}>Statusu yenilə</Button>}>
            {statusExplain[company.status]}
          </Alert>
        )}
      </div>

      {q.isError ? (
        <Card padded={false}><EmptyState kind="error" description={errorMessage(q.error)} action={<Button variant="secondary" onClick={() => void q.refetch()}>Yenidən yüklə</Button>} /></Card>
      ) : (
        <div className="flex flex-col gap-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard loading={q.isLoading} label="Satış" value={<MoneyStack items={d?.sales} />} caption="yaradılmış rezervasiyaların cəmi" />
            <KpiCard loading={q.isLoading} label="Daxil olan ödənişlər" value={<MoneyStack items={d?.revenue} />} caption={d && d.expenses.length ? `xərclər: ${d.expenses.map((m) => formatMoney(m.amount, m.currency)).join(', ')}` : 'seçilmiş dövr'} />
            <KpiCard loading={q.isLoading} label="Qalıq borc" value={<MoneyStack items={d?.receivables} />} caption="ödənilməmiş məbləğ" />
            <KpiCard loading={q.isLoading} label="Rezervasiyalar" value={d ? formatNumber(d.bookings) : ''} caption={d ? `${d.newBookings} yeni, ${d.confirmedBookings} təsdiqlənib` : undefined} />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <KpiCard loading={q.isLoading} label="Aktiv turlar" value={d ? formatNumber(d.activeTours) : ''} caption="axtarışda görünən" />
            <KpiCard loading={q.isLoading} label="Yeni müraciətlər" value={d ? formatNumber(d.newLeads) : ''} caption="seçilmiş dövrdə" />
            <KpiCard loading={q.isLoading} label="Açıq tapşırıqlar" value={d ? formatNumber(d.openTasks) : ''} caption={d ? (d.overdueTasks ? `${d.overdueTasks} gecikib` : 'gecikən yoxdur') : undefined} />
          </div>

          <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <Card>
              <CardHeader title="Rezervasiyalar" description="Gündəlik yeni rezervasiya sayı" />
              {d ? (
                <BarChart caption="Gündəlik rezervasiya sayı" data={d.series.map((p) => ({ label: formatDate(p.date, false).replace(/ \S+$/, (m) => m.slice(0, 4)), value: p.bookings, detail: `${p.bookings} rezervasiya` }))} />
              ) : (
                <Skeleton className="h-52 w-full" />
              )}
            </Card>
            <Card>
              <CardHeader title="Mənbələr" description="Rezervasiya sayı" />
              {!d ? <Skeleton className="h-40 w-full" /> : d.bySource.length === 0 ? <p className="type-p-body text-fg-2">Seçilmiş dövrdə rezervasiya yoxdur.</p> : <ShareBars items={d.bySource.map((s) => ({ label: sourceLabels[s.key] ?? s.key, value: s.count, detail: String(s.count) }))} />}
            </Card>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <Card>
              <CardHeader title="Son fəaliyyətlər" />
              {!d ? <Skeleton className="h-40 w-full" /> : d.recent.length === 0 ? <p className="type-p-body text-fg-2">Hələlik fəaliyyət yoxdur.</p> : (
                <ul className="divide-y divide-line">
                  {d.recent.slice(0, 8).map((a, i) => (
                    <li key={i} className="py-3">
                      <p className="type-p-body font-semibold text-fg">{activityLabels[a.type] ?? a.type}</p>
                      <p className="type-p-body truncate text-fg-2">{a.title}</p>
                      <p className="type-caption text-muted">{formatDateTime(a.at)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card>
              <CardHeader title="Yaxınlaşan səfərlər" description="Doluluq: rezerv olunmuş yer / ümumi yer" />
              {!d ? <Skeleton className="h-40 w-full" /> : d.upcoming.length === 0 ? <p className="type-p-body text-fg-2">Yaxınlaşan səfər yoxdur.</p> : (
                <ul className="divide-y divide-line">
                  {d.upcoming.map((u, i) => (
                    <li key={i} className="flex items-center justify-between gap-4 py-3">
                      <div className="min-w-0">
                        <p className="type-p-body truncate font-semibold text-fg">{u.title}</p>
                        <p className="type-caption text-muted">{formatDate(u.date)}</p>
                      </div>
                      <p className="num type-p-body shrink-0 text-fg">{u.booked} / {u.capacity}</p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
