import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, ConfirmDialog, EmptyState, IconButton, Menu, Skeleton, formatDate, formatMoney, useToast, type MenuItem, Facts } from '@aztrip/ui';
import type { CustomerBooking, CustomerOverview, Page, QuotationRow } from '@aztrip/api';
import { errorMessage, isApiError } from '@aztrip/api';
import { ArrowLeft, Banknote, CalendarCheck, Cake, FileText, Mail, MoreHorizontal, Pencil, Phone, Plus, StickyNote, Trash2, UserRound, Wallet, Hash, CalendarClock } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { StatusPill } from '../../components/StatusPill';
import { useAuth } from '../../auth/AuthProvider';
import { api, B } from '../../lib/api';
import { moneyList } from '../../lib/download';
import { bookingStatusLabels, bookingStatusTone, customerSources, paymentStatusLabels, quotationStatusLabels } from '../../lib/labels';
import { CustomerDialog } from './CustomerDialog';
import { Avatar } from './CustomersPage';

function Tile({ icon, label, value, tone }: { icon: ReactNode; label: string; value: string; tone?: 'primary' }) {
  return (
    <Card>
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-control bg-[#FFEDD5] text-[#C2410C] [&>svg]:size-5" aria-hidden="true">{icon}</span>
        <div className="min-w-0"><p className="type-caption text-muted">{label}</p><p className={`num break-words text-lg font-bold ${tone === 'primary' ? 'text-primary' : 'text-fg'}`}>{value}</p></div>
      </div>
    </Card>
  );
}

function Detail({ c }: { c: CustomerOverview }) {
  const { can } = useAuth();
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const money = (n: number, cur: string) => formatMoney(n, cur);

  const bookings = useQuery({ queryKey: ['customers', c.id, 'bookings'], queryFn: () => api.get<CustomerBooking[]>(`${B}/customers/${c.id}/bookings`), enabled: can('bookings.view') });
  const quotations = useQuery({ queryKey: ['quotations', 'list', { customerId: c.id }], queryFn: () => api.get<Page<QuotationRow>>(`${B}/quotations`, { customerId: c.id, size: 5 }), enabled: can('quotations.view') });
  const remove = useMutation({
    mutationFn: () => api.delete(`${B}/customers/${c.id}`),
    onSuccess: () => { qc.removeQueries({ queryKey: ['customers', c.id] }); void qc.invalidateQueries({ queryKey: ['customers', 'list'] }); toast.show({ tone: 'success', title: 'Müştəri silindi' }); nav('/customers'); },
    onError: (e) => { setDeleting(false); toast.show({ tone: 'danger', title: isApiError(e) && e.code === 'ACTIVE_BOOKINGS' ? 'Müştəri silinə bilmir' : errorMessage(e), description: isApiError(e) && e.code === 'ACTIVE_BOOKINGS' ? 'Aktiv rezervasiyası olan müştəri silinmir. Əvvəlcə rezervasiyaları tamamlayın və ya ləğv edin.' : undefined }); },
  });

  const menu: MenuItem[] = [];
  if (can('customers.delete')) menu.push({ label: 'Müştərini sil', icon: <Trash2 size={16} />, destructive: true, onSelect: () => setDeleting(true) });
  const source = customerSources.find(([v]) => v === c.source)?.[1] ?? c.source;

  return (
    <div className="mx-auto w-full max-w-[1280px]">
      <header className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-3">
        <Link to="/customers" aria-label="Müştərilərə qayıt" className="flex size-11 shrink-0 items-center justify-center rounded-control border border-line-input bg-white text-fg-2 hover:bg-page-alt"><ArrowLeft size={18} /></Link>
        <Avatar name={c.fullName} size={52} />
        <div className="min-w-0 flex-1 basis-60">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="type-p-title truncate text-fg">{c.fullName}</h1>
            {c.hasAccount && <StatusPill tone="info">AzTrip hesabı var</StatusPill>}
          </div>
          <p className="type-p-body mt-0.5 text-fg-2">Mənbə: {source}. Əlavə edilib: {formatDate(c.createdAt)}.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {can('quotations.create') && <Button variant="secondary" iconStart={<FileText size={18} />} onClick={() => nav(`/quotations/new?customer=${c.id}`)}>Təklif yarat</Button>}
          {can('bookings.create') && <Button variant="secondary" iconStart={<Plus size={18} />} onClick={() => nav(`/bookings?new=1&customer=${c.id}`)}>Yeni rezervasiya</Button>}
          {can('customers.update') && <Button iconStart={<Pencil size={18} />} onClick={() => setEditing(true)}>Redaktə et</Button>}
          {menu.length > 0 && <Menu label="Müştəri əməliyyatları" items={menu} trigger={<IconButton label="Digər əməliyyatlar" variant="bordered"><MoreHorizontal size={20} /></IconButton>} />}
        </div>
      </header>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Tile icon={<CalendarCheck />} label="Rezervasiyalar" value={String(c.bookingCount)} />
        <Tile icon={<Banknote />} label="Hesablanıb" value={moneyList(c.billed, money)} />
        <Tile icon={<Wallet />} label="Ödənilib" value={moneyList(c.paid, money)} />
        <Tile icon={<Banknote />} label="Qalıq borc" value={moneyList(c.outstanding, money)} tone={c.outstanding.some((m) => m.amount > 0) ? 'primary' : undefined} />
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          {can('bookings.view') && (
            <Card padded={false} className="overflow-hidden">
              <div className="px-5 pb-3 pt-5"><h2 className="type-p-section text-fg">Rezervasiyalar</h2><p className="type-p-body text-fg-2">Bu müştərinin bütün rezervasiyaları.</p></div>
              {bookings.isLoading ? <div className="px-5 pb-5"><Skeleton className="h-24 w-full" /></div> : bookings.isError ? <div className="px-5 pb-5"><Alert tone="danger">{errorMessage(bookings.error)}</Alert></div> : !bookings.data?.length ? <p className="type-p-body px-5 pb-5 text-fg-2">Hələlik rezervasiya yoxdur.</p> : (
                <div className="max-w-full overflow-x-auto">
                  <table className="w-full min-w-[520px] text-sm">
                    <thead><tr className="border-y border-line text-left text-muted"><th className="px-5 py-2 font-medium">Kod</th><th className="px-3 py-2 font-medium">Xidmət</th><th className="px-3 py-2 text-right font-medium">Məbləğ</th><th className="px-5 py-2 font-medium">Status</th></tr></thead>
                    <tbody>
                      {bookings.data.map((b) => (
                        <tr key={b.id} className="cursor-pointer border-b border-line last:border-0 hover:bg-page-alt/60" onClick={() => nav(`/bookings/${b.id}`)}>
                          <td className="whitespace-nowrap px-5 py-3"><Link to={`/bookings/${b.id}`} className="num font-semibold text-fg hover:text-primary" onClick={(e) => e.stopPropagation()}>{b.code}</Link></td>
                          <td className="px-3 py-3"><p className="max-w-[260px] truncate text-fg">{b.serviceTitle}</p><p className="type-caption text-muted">{b.serviceDate ? formatDate(b.serviceDate) : 'Tarix göstərilməyib'}</p></td>
                          <td className="whitespace-nowrap px-3 py-3 text-right"><span className="num font-semibold text-fg">{formatMoney(b.total, b.currency)}</span>{b.paid > 0 && b.paid < b.total && <span className="type-caption block text-muted">Ödənilib: {formatMoney(b.paid, b.currency)}</span>}</td>
                          <td className="px-5 py-3"><div className="flex flex-col items-start gap-1"><StatusPill size="sm" tone={bookingStatusTone[b.status]}>{bookingStatusLabels[b.status] ?? b.status}</StatusPill><StatusPill size="sm" tone={paymentStatusLabels[b.paymentStatus]?.tone}>{paymentStatusLabels[b.paymentStatus]?.label ?? b.paymentStatus}</StatusPill></div></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}

          {can('quotations.view') && (
            <Card padded={false} className="overflow-hidden">
              <div className="flex flex-wrap items-start justify-between gap-3 px-5 pb-3 pt-5">
                <div><h2 className="type-p-section text-fg">Təkliflər</h2><p className="type-p-body text-fg-2">Bu müştəriyə hazırladığınız təkliflər.</p></div>
                {can('quotations.create') && <Button variant="secondary" size="sm" iconStart={<Plus size={16} />} onClick={() => nav(`/quotations/new?customer=${c.id}`)}>Yeni təklif</Button>}
              </div>
              {quotations.isLoading ? <div className="px-5 pb-5"><Skeleton className="h-16 w-full" /></div> : quotations.isError ? <div className="px-5 pb-5"><Alert tone="danger">{errorMessage(quotations.error)}</Alert></div> : !quotations.data?.items.length ? <p className="type-p-body px-5 pb-5 text-fg-2">Hələlik təklif yoxdur.</p> : (
                <ul className="border-t border-line">
                  {quotations.data.items.map((x) => (
                    <li key={x.id} className="flex cursor-pointer flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3 last:border-0 hover:bg-page-alt/60" onClick={() => nav(`/quotations/${x.id}`)}>
                      <div className="min-w-0"><Link to={`/quotations/${x.id}`} className="block max-w-[320px] truncate font-medium text-fg hover:text-primary" onClick={(e) => e.stopPropagation()}>{x.title}</Link><p className="type-caption num text-muted"><Facts items={[[Hash, x.code], [CalendarClock, x.validUntil ? `${formatDate(x.validUntil)} tarixinədək` : '']]} /></p></div>
                      <StatusPill size="sm" tone={quotationStatusLabels[x.status]?.tone}>{quotationStatusLabels[x.status]?.label ?? x.status}</StatusPill>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}
        </div>

        <aside className="flex min-w-0 flex-col gap-6">
          <Card>
            <div className="mb-4 flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-control bg-[#FFEDD5] text-[#C2410C]" aria-hidden="true"><UserRound size={20} /></span><h2 className="type-p-card text-fg">Əlaqə məlumatları</h2></div>
            <ul className="flex flex-col gap-3 text-sm">
              {!can('customers.contact') ? <li className="text-fg-2">Telefon və e-poçt sizin rol üçün gizlidir</li> : <>
              <li>{c.phone ? <a href={`tel:${c.phone}`} className="num inline-flex items-center gap-2.5 text-fg hover:text-primary"><Phone size={16} className="text-muted" aria-hidden="true" />{c.phone}</a> : <span className="inline-flex items-center gap-2.5 text-fg-2"><Phone size={16} className="text-muted" aria-hidden="true" />Telefon göstərilməyib</span>}</li>
              <li>{c.email ? <a href={`mailto:${c.email}`} className="inline-flex items-center gap-2.5 break-all text-fg hover:text-primary"><Mail size={16} className="shrink-0 text-muted" aria-hidden="true" />{c.email}</a> : <span className="inline-flex items-center gap-2.5 text-fg-2"><Mail size={16} className="text-muted" aria-hidden="true" />E-poçt göstərilməyib</span>}</li>
              </>}
              <li className="inline-flex items-center gap-2.5 text-fg-2"><Cake size={16} className="text-muted" aria-hidden="true" />{c.birthDate ? formatDate(c.birthDate) : 'Doğum tarixi göstərilməyib'}</li>
            </ul>
            <dl className="mt-4 grid gap-2 border-t border-line pt-4 text-sm">
              <div className="flex justify-between gap-4"><dt className="text-fg-2">Məsul əməkdaş</dt><dd className="text-right font-medium text-fg">{c.assignedName ?? 'Təyin edilməyib'}</dd></div>
            </dl>
          </Card>
          <Card>
            <div className="mb-3 flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-control bg-[#FFEDD5] text-[#C2410C]" aria-hidden="true"><StickyNote size={20} /></span><h2 className="type-p-card text-fg">Qeydlər</h2></div>
            {c.notes ? <p className="type-p-body whitespace-pre-line break-words text-fg-2">{c.notes}</p> : <p className="type-p-body text-fg-2">Qeyd yoxdur.</p>}
          </Card>
        </aside>
      </div>

      {editing && <CustomerDialog customer={c} onClose={() => setEditing(false)} onSaved={(next) => qc.setQueryData(['customers', c.id], next)} />}
      <ConfirmDialog open={deleting} onClose={() => setDeleting(false)} onConfirm={() => remove.mutate()} loading={remove.isPending} destructive title="Müştəri silinsin?" description={`"${c.fullName}" müştəri bazasından silinəcək. Keçmiş rezervasiyalar qalır.`} confirmLabel="Sil" cancelLabel="Geri" />
    </div>
  );
}

export function CustomerDetailPage() {
  const { id } = useParams();
  const q = useQuery({ queryKey: ['customers', id], queryFn: () => api.get<CustomerOverview>(`${B}/customers/${id}`) });
  if (q.isLoading) return <div className="mx-auto max-w-[1280px]"><Skeleton className="mb-6 h-14 w-1/2" /><div className="mb-6 grid gap-4 sm:grid-cols-4"><Skeleton className="h-20" /><Skeleton className="h-20" /><Skeleton className="h-20" /><Skeleton className="h-20" /></div><Skeleton className="h-72 w-full" /></div>;
  if (q.isError || !q.data) {
    const nf = isApiError(q.error) && q.error.isNotFound;
    return <EmptyState kind={nf ? 'search' : 'error'} title={nf ? 'Müştəri tapılmadı' : undefined} description={nf ? 'Bu müştəri silinib və ya sizin şirkətə aid deyil.' : errorMessage(q.error)} action={<Button variant="secondary" onClick={() => void q.refetch()}>Yenidən yüklə</Button>} />;
  }
  return <Detail c={q.data} />;
}
