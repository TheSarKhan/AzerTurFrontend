import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, ConfirmDialog, EmptyState, IconButton, Skeleton, Textarea, formatDate, formatDateTime, formatMoney, useToast } from '@aztrip/ui';
import type { BookingDetail } from '@aztrip/api';
import { errorMessage, isApiError } from '@aztrip/api';
import { ArrowLeft, Banknote, CalendarDays, Download, FileText, Mail, MessageSquare, Pencil, Phone, Plus, Trash2, Undo2, Users } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { StatusPill } from '../../components/StatusPill';
import { useAuth } from '../../auth/AuthProvider';
import { api, B } from '../../lib/api';
import { saveBlob, holdLeft } from '../../lib/download';
import { bookingActionLabels, bookingDocKinds, bookingStatusLabels, bookingStatusTone, methodLabel, paymentStatusLabels, sourceLabel } from '../../lib/labels';
import { TicketsCard } from './TicketsCard';
import { ActionDialog, CompleteRefundDialog, DocumentDialog, EditBookingDialog, PaymentDialog, RefundDialog, TravelersDialog, VoidDialog } from './BookingDialogs';

type Dlg = { t: 'action'; action: string } | { t: 'payment' } | { t: 'void'; id: string } | { t: 'refund' } | { t: 'refundDone'; id: string } | { t: 'travelers' } | { t: 'doc' } | { t: 'edit' };

const PAYABLE = ['NEW', 'PENDING_CONFIRMATION', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED'];
const eventLabel: Record<string, string> = { CREATED: 'Yaradıldı', STATUS: 'Status', PAYMENT: 'Ödəniş', REFUND: 'Qaytarma', NOTE: 'Qeyd', ASSIGNMENT: 'Təyinat', DOCUMENT: 'Sənəd', TRAVELERS: 'Səyahətçilər', SYSTEM: 'Sistem' };
const passengerLabel: Record<string, string> = { ADULT: 'Böyük', CHILD: 'Uşaq', INFANT: 'Körpə', PACKAGE: 'Paket' };

function Section({ icon, title, hint, action, children }: { icon: ReactNode; title: string; hint?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-[#FFEDD5] text-[#C2410C] [&>svg]:size-5" aria-hidden="true">{icon}</span>
        <div className="min-w-0 flex-1 basis-40"><h2 className="type-p-card text-fg">{title}</h2>{hint && <p className="type-p-body text-fg-2">{hint}</p>}</div>
        {action}
      </div>
      {children}
    </Card>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: 'primary' | 'danger' }) {
  return (
    <div className="rounded-control bg-page-alt/70 px-3 py-2.5">
      <p className="type-caption text-muted">{label}</p>
      <p className={`num text-base font-bold ${tone === 'primary' ? 'text-primary' : tone === 'danger' ? 'text-danger' : 'text-fg'}`}>{value}</p>
    </div>
  );
}

function Detail({ b }: { b: BookingDetail }) {
  const { can } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();
  const [dlg, setDlg] = useState<Dlg | null>(null);
  const [confirm, setConfirm] = useState<{ kind: 'cancelRefund'; id: string } | { kind: 'deleteDoc'; id: string } | null>(null);
  const [note, setNote] = useState('');
  const money = (n: number) => formatMoney(n, b.currency);

  const onDone = (next: BookingDetail, message?: string) => {
    qc.setQueryData(['booking', b.id], next);
    void qc.invalidateQueries({ queryKey: ['bookings'] });
    void qc.invalidateQueries({ queryKey: ['dashboard'] });
    if (message) toast.show({ tone: 'success', title: message });
  };
  const fail = (e: unknown) => toast.show({ tone: 'danger', title: errorMessage(e) });

  const addNote = useMutation({ mutationFn: () => api.post<BookingDetail>(`${B}/bookings/${b.id}/notes`, { body: note.trim() }), onSuccess: (x) => { setNote(''); onDone(x); }, onError: fail });
  const cancelRefund = useMutation({ mutationFn: (id: string) => api.post<BookingDetail>(`${B}/bookings/${b.id}/refunds/${id}/cancel`), onSuccess: (x) => { onDone(x, 'Qaytarma ləğv edildi'); setConfirm(null); }, onError: fail });
  const deleteDoc = useMutation({ mutationFn: (id: string) => api.delete<BookingDetail>(`${B}/bookings/${b.id}/documents/${id}`), onSuccess: (x) => { onDone(x, 'Sənəd silindi'); setConfirm(null); }, onError: fail });
  const download = useMutation({ mutationFn: (d: { fileId: string; fileName: string }) => api.download(`${B}/files/${d.fileId}`).then(({ blob }) => saveBlob(blob, d.fileName)), onError: fail });

  const st = bookingStatusTone[b.status];
  const ps = paymentStatusLabels[b.paymentStatus];
  const hold = b.status === 'NEW' || b.status === 'PENDING_CONFIRMATION' ? holdLeft(b.holdExpiresAt) : null;
  const canUpdate = can('bookings.update');
  const canPay = can('payments.record');
  const actions = b.actions.filter((a) => bookingActionLabels[a]);
  const main = actions.filter((a) => !bookingActionLabels[a]!.destructive);
  const risky = actions.filter((a) => bookingActionLabels[a]!.destructive);
  const refundable = Math.max(0, b.paid - b.refunded);
  const pendingRefund = b.refunds.some((r) => r.status === 'PENDING');
  const events = [...b.events].sort((x, y) => y.createdAt.localeCompare(x.createdAt));
  const pax = [b.adults && `${b.adults} böyük`, b.children && `${b.children} uşaq`, b.infants && `${b.infants} körpə`].filter(Boolean).join(', ');

  return (
    <div className="mx-auto w-full max-w-[1280px]">
      <header className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-3">
        <Link to="/bookings" aria-label="Rezervasiyalara qayıt" className="flex size-11 shrink-0 items-center justify-center rounded-control border border-line-input bg-white text-fg-2 hover:bg-page-alt"><ArrowLeft size={18} /></Link>
        <div className="min-w-0 flex-1 basis-72">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="type-p-title num text-fg">{b.code}</h1>
            <StatusPill tone={st}>{bookingStatusLabels[b.status] ?? b.status}</StatusPill>
            <StatusPill tone={ps?.tone}>{ps?.label ?? b.paymentStatus}</StatusPill>
          </div>
          <p className="type-p-body mt-0.5 text-fg-2">{b.serviceTitle}. Mənbə: {sourceLabel(b.source)}. Yaradılıb: {formatDateTime(b.createdAt)}.</p>
        </div>
        {can('bookings.confirm') && actions.length > 0 && (
          <div className="flex flex-wrap items-center gap-3">
            {risky.map((a) => <Button key={a} variant="secondary" className="text-danger" onClick={() => setDlg({ t: 'action', action: a })}>{bookingActionLabels[a]!.label}</Button>)}
            {main.map((a, i) => <Button key={a} size="lg" variant={i === 0 ? 'primary' : 'secondary'} onClick={() => setDlg({ t: 'action', action: a })}>{bookingActionLabels[a]!.label}</Button>)}
          </div>
        )}
      </header>

      <div className="mb-6 flex flex-col gap-3 empty:hidden">
        {b.cancellationRequested && <Alert tone="danger" title="Müştəri ləğv sorğusu göndərib">Ləğv şərtlərinə görə qərar verin. Səbəb aşağıdakı tarixçədədir.</Alert>}
        {hold && <Alert tone={hold.expired ? 'danger' : 'warning'} title={hold.expired ? 'Cavab müddəti bitib' : `Cavab müddəti: ${hold.text}`}>{hold.expired ? 'Sistem sorğunun müddətini avtomatik bitirəcək.' : `Yer hələ ayrılmayıb, təsdiq etdikdə ayrılacaq. ${formatDateTime(b.holdExpiresAt)} tarixinədək cavab verməsəniz, sorğunun müddəti bitəcək.`}</Alert>}
        {(b.status === 'CANCELLED' || b.status === 'REJECTED') && b.cancelReason && <Alert tone="info" title={b.status === 'REJECTED' ? 'Rədd səbəbi' : 'Ləğv səbəbi'}>{b.cancelReason}</Alert>}
        {can('bookings.confirm') && (b.status === 'CONFIRMED' || b.status === 'IN_PROGRESS') && b.outstanding > 0 && <Alert tone="info" title="Tamamlamaq üçün tam ödəniş lazımdır">Qalıq {money(b.outstanding)} qeyd edildikdən sonra "Tamamla" düyməsi görünəcək.</Alert>}
        {pendingRefund && <Alert tone="warning" title="Qaytarma gözləyir">Pulu müştəriyə qaytardıqdan sonra "Qaytarma tamamlandı" düyməsini basın.</Alert>}
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Section icon={<CalendarDays />} title="Xidmət" hint={b.serviceDate ? `${formatDate(b.serviceDate)}${b.serviceEndDate ? ` – ${formatDate(b.serviceEndDate)}` : ''}` : 'Tarix göstərilməyib'}>
            <p className="type-p-card mb-1 text-fg">{b.serviceTitle}</p>
            <p className="type-p-body mb-4 text-fg-2">{pax || 'Say göstərilməyib'}{b.seats > 0 ? `, ${b.seats} yer` : ''}</p>
            {b.items.length > 0 && <div className="max-w-full overflow-x-auto">
              <table className="w-full min-w-[420px] text-sm">
                <thead><tr className="border-y border-line text-left text-muted"><th className="py-2 pr-3 font-medium">Bənd</th><th className="px-3 py-2 text-right font-medium">Say</th><th className="px-3 py-2 text-right font-medium">Qiymət</th><th className="py-2 pl-3 text-right font-medium">Cəmi</th></tr></thead>
                <tbody>
                  {b.items.map((i, k) => <tr key={k} className="border-b border-line"><td className="py-2.5 pr-3 text-fg">{i.description}</td><td className="num px-3 py-2.5 text-right text-fg-2">{i.quantity}</td><td className="num px-3 py-2.5 text-right text-fg-2">{money(i.unitPrice)}</td><td className="num py-2.5 pl-3 text-right font-medium text-fg">{money(i.total)}</td></tr>)}
                </tbody>
              </table>
            </div>}
            <dl className="mt-4 ml-auto grid max-w-xs gap-1.5 text-sm">
              <div className="flex justify-between gap-6"><dt className="text-fg-2">Ara cəm</dt><dd className="num text-fg">{money(b.subtotal)}</dd></div>
              {b.discount > 0 && <div className="flex justify-between gap-6"><dt className="text-fg-2">Endirim</dt><dd className="num text-fg">-{money(b.discount)}</dd></div>}
              <div className="flex justify-between gap-6 border-t border-line pt-2 text-base font-bold"><dt>Cəmi</dt><dd className="num">{money(b.total)}</dd></div>
            </dl>
          </Section>

          <Section icon={<Banknote />} title="Ödənişlər" hint="Ödənişlər birbaşa şirkətə edilir, burada qeyd olunur."
            action={canPay && (refundable > 0 || PAYABLE.includes(b.status)) && <div className="flex flex-wrap gap-2">{refundable > 0 && <Button size="sm" variant="secondary" onClick={() => setDlg({ t: 'refund' })}>Qaytarma</Button>}{PAYABLE.includes(b.status) && <Button size="sm" iconStart={<Plus size={16} />} disabled={b.outstanding <= 0} title={b.outstanding <= 0 ? 'Qalıq yoxdur' : undefined} onClick={() => setDlg({ t: 'payment' })}>Ödəniş qeyd et</Button>}</div>}>
            <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Cəmi" value={money(b.total)} />
              <Stat label="Ödənilib" value={money(b.paid)} />
              <Stat label="Qaytarılıb" value={money(b.refunded)} />
              <Stat label="Qalıq" value={money(b.outstanding)} tone={b.outstanding > 0 ? 'primary' : undefined} />
            </div>
            {b.payments.length === 0 ? <p className="type-p-body text-fg-2">Hələlik ödəniş qeyd olunmayıb.</p> : (
              <ul className="divide-y divide-line border-y border-line">
                {b.payments.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                    <div className="min-w-0 flex-1 basis-48">
                      <p className={`font-medium ${p.voided ? 'text-muted line-through' : 'text-fg'}`}>{methodLabel(p.method)}{p.reference ? `, ${p.reference}` : ''}</p>
                      <p className="type-caption text-muted">{formatDateTime(p.paidAt)}{p.recordedBy ? `, ${p.recordedBy}` : ''}{p.note ? `. ${p.note}` : ''}{p.voided && p.voidReason ? `. Ləğv səbəbi: ${p.voidReason}` : ''}</p>
                    </div>
                    {p.voided && <StatusPill size="sm">Ləğv edilib</StatusPill>}
                    <span className={`num font-semibold ${p.voided ? 'text-muted line-through' : 'text-fg'}`}>{formatMoney(p.amount, p.currency)}</span>
                    {canPay && !p.voided && <IconButton label="Ödənişi ləğv et" onClick={() => setDlg({ t: 'void', id: p.id })}><Undo2 size={16} /></IconButton>}
                  </li>
                ))}
              </ul>
            )}
            {b.refunds.length > 0 && (
              <div className="mt-5">
                <h3 className="type-label mb-2 text-fg">Qaytarmalar</h3>
                <ul className="divide-y divide-line border-y border-line">
                  {b.refunds.map((r) => (
                    <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                      <div className="min-w-0 flex-1 basis-48"><p className="text-fg">{r.reason}</p><p className="type-caption text-muted">{r.status === 'COMPLETED' && r.refundedAt ? `${formatDateTime(r.refundedAt)}, ${methodLabel(r.method)}` : formatDateTime(r.createdAt)}</p></div>
                      <StatusPill size="sm" tone={r.status === 'COMPLETED' ? 'success' : r.status === 'PENDING' ? 'warning' : 'neutral'}>{{ PENDING: 'Gözləyir', COMPLETED: 'Tamamlandı', CANCELLED: 'Ləğv edilib' }[r.status]}</StatusPill>
                      <span className="num font-semibold text-fg">{formatMoney(r.amount, r.currency)}</span>
                      {canPay && r.status === 'PENDING' && <div className="flex gap-2"><Button size="sm" variant="secondary" onClick={() => setDlg({ t: 'refundDone', id: r.id })}>Tamamlandı</Button><Button size="sm" variant="tertiary" onClick={() => setConfirm({ kind: 'cancelRefund', id: r.id })}>Ləğv et</Button></div>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Section>

          <Section icon={<Users />} title="Səyahətçilər" hint={b.travelers.length ? `${b.travelers.length} nəfər` : 'Hələlik səyahətçi məlumatı yoxdur'}
            action={canUpdate && <Button size="sm" variant="secondary" iconStart={<Pencil size={14} />} onClick={() => setDlg({ t: 'travelers' })}>{b.travelers.length ? 'Redaktə et' : 'Əlavə et'}</Button>}>
            {b.travelers.length === 0 ? <p className="type-p-body text-fg-2">Pasport və digər məlumatları əlavə edin.</p> : (
              <div className="max-w-full overflow-x-auto">
                <table className="w-full min-w-[480px] text-sm">
                  <thead><tr className="border-y border-line text-left text-muted"><th className="py-2 pr-3 font-medium">Ad</th><th className="px-3 py-2 font-medium">Növ</th><th className="px-3 py-2 font-medium">Doğum tarixi</th><th className="py-2 pl-3 font-medium">Pasport</th></tr></thead>
                  <tbody>
                    {b.travelers.map((t) => (
                      <tr key={t.id} className="border-b border-line">
                        <td className="py-2.5 pr-3 font-medium text-fg">{t.fullName}{t.lead && <>{' '}<span className="type-caption ml-2 inline-block whitespace-nowrap rounded-full bg-page-alt px-2 py-0.5 font-medium text-fg-2">əlaqə şəxsi</span></>}</td>
                        <td className="px-3 py-2.5 text-fg-2">{passengerLabel[t.passengerType ?? ''] ?? 'Göstərilməyib'}</td>
                        <td className="px-3 py-2.5 text-fg-2">{t.birthDate ? formatDate(t.birthDate) : 'Göstərilməyib'}</td>
                        <td className="num py-2.5 pl-3 text-fg-2">{t.passportMasked ?? 'Göstərilməyib'}{t.passportExpiry ? `, ${formatDate(t.passportExpiry)}` : ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>

          <Section icon={<FileText />} title="Sənədlər" hint="Müqavilə, bilet, voucher və digər fayllar."
            action={canUpdate && <Button size="sm" variant="secondary" iconStart={<Plus size={16} />} onClick={() => setDlg({ t: 'doc' })}>Sənəd əlavə et</Button>}>
            {b.documents.length === 0 ? <p className="type-p-body text-fg-2">Sənəd əlavə edilməyib.</p> : (
              <ul className="divide-y divide-line border-y border-line">
                {b.documents.map((d) => (
                  <li key={d.id} className="flex items-center gap-3 py-3">
                    <div className="min-w-0 flex-1"><p className="truncate font-medium text-fg">{d.fileName}</p><p className="type-caption text-muted">{bookingDocKinds.find(([k]) => k === d.kind)?.[1] ?? d.kind}, {formatDate(d.createdAt)}{d.note ? `. ${d.note}` : ''}</p></div>
                    <IconButton label="Yüklə" onClick={() => download.mutate({ fileId: d.fileId, fileName: d.fileName })}><Download size={16} /></IconButton>
                    {canUpdate && <IconButton label="Sil" onClick={() => setConfirm({ kind: 'deleteDoc', id: d.id })}><Trash2 size={16} /></IconButton>}
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>

        <aside className="flex min-w-0 flex-col gap-6">
          <Section icon={<Users />} title="Müştəri" action={canUpdate && <IconButton label="Əlaqə məlumatlarını və qeydləri redaktə et" variant="bordered" onClick={() => setDlg({ t: 'edit' })}><Pencil size={18} /></IconButton>}>
            {b.customerId && can('customers.view') ? <Link to={`/customers/${b.customerId}`} className="type-p-card text-fg hover:text-primary hover:underline">{b.contactName}</Link> : <p className="type-p-card text-fg">{b.contactName}</p>}
            <ul className="mt-2 flex flex-col gap-2 text-sm">
              {!can('customers.contact') ? <li className="text-fg-2">Telefon və e-poçt sizin rol üçün gizlidir</li> : <>
              {b.contactPhone ? <li><a href={`tel:${b.contactPhone}`} className="num inline-flex items-center gap-2 text-fg hover:text-primary"><Phone size={15} className="text-muted" aria-hidden="true" />{b.contactPhone}</a></li> : <li className="text-fg-2">Telefon göstərilməyib</li>}
              {b.contactEmail ? <li><a href={`mailto:${b.contactEmail}`} className="inline-flex items-center gap-2 break-all text-fg hover:text-primary"><Mail size={15} className="shrink-0 text-muted" aria-hidden="true" />{b.contactEmail}</a></li> : <li className="text-fg-2">E-poçt göstərilməyib</li>}
              </>}
            </ul>
            <dl className="mt-4 grid gap-2 border-t border-line pt-4 text-sm">
              <div className="flex justify-between gap-4"><dt className="text-fg-2">Məsul əməkdaş</dt><dd className="text-right font-medium text-fg">{b.assignedName ?? 'Təyin edilməyib'}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-fg-2">Mənbə</dt><dd className="font-medium text-fg">{sourceLabel(b.source)}</dd></div>
              {b.confirmedAt && <div className="flex justify-between gap-4"><dt className="text-fg-2">Təsdiq tarixi</dt><dd className="text-fg">{formatDate(b.confirmedAt)}</dd></div>}
            </dl>
          </Section>

          {can('tickets.view') && <TicketsCard bookingId={b.id} status={b.status} hasEmail={!!b.contactEmail} />}

          {(b.customerNote || b.internalNote) && (
            <Card>
              {b.customerNote && <div className="mb-4 last:mb-0"><h2 className="type-label mb-1 text-fg">Müştəri qeydi</h2><p className="type-p-body whitespace-pre-line text-fg-2">{b.customerNote}</p></div>}
              {b.internalNote && <div><h2 className="type-label mb-1 text-fg">Daxili qeyd</h2><p className="type-p-body whitespace-pre-line text-fg-2">{b.internalNote}</p></div>}
            </Card>
          )}

          <Section icon={<MessageSquare />} title="Tarixçə" hint="Statuslar, ödənişlər və qeydlər.">
            {canUpdate && (
              <div className="mb-4">
                <Textarea rows={2} maxLength={4000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Daxili qeyd yazın" aria-label="Yeni qeyd" />
                <Button className="mt-2" size="sm" variant="secondary" loading={addNote.isPending} disabled={!note.trim()} onClick={() => addNote.mutate()}>Qeyd əlavə et</Button>
              </div>
            )}
            <ol className="relative flex flex-col gap-4 border-l border-line pl-5">
              {events.map((e) => (
                <li key={e.id} className="relative">
                  <span className="absolute -left-[25px] top-1.5 size-2 rounded-full bg-primary" aria-hidden="true" />
                  <p className="text-sm font-medium text-fg">
                    {e.kind === 'STATUS' && e.toStatus ? `${bookingStatusLabels[e.fromStatus ?? ''] ?? 'Yeni'} → ${bookingStatusLabels[e.toStatus] ?? e.toStatus}` : eventLabel[e.kind] ?? e.kind}
                  </p>
                  {e.body && <p className="type-p-body whitespace-pre-line break-words text-fg-2">{e.body}</p>}
                  <p className="type-caption text-muted">{formatDateTime(e.createdAt)}{e.actorLabel ? `, ${e.actorLabel}` : ''}</p>
                </li>
              ))}
            </ol>
          </Section>
        </aside>
      </div>

      {dlg?.t === 'action' && <ActionDialog booking={b} action={dlg.action} onClose={() => setDlg(null)} onDone={onDone} />}
      {dlg?.t === 'payment' && <PaymentDialog booking={b} onClose={() => setDlg(null)} onDone={onDone} />}
      {dlg?.t === 'void' && <VoidDialog booking={b} paymentId={dlg.id} onClose={() => setDlg(null)} onDone={onDone} />}
      {dlg?.t === 'refund' && <RefundDialog booking={b} onClose={() => setDlg(null)} onDone={onDone} />}
      {dlg?.t === 'refundDone' && <CompleteRefundDialog booking={b} refundId={dlg.id} onClose={() => setDlg(null)} onDone={onDone} />}
      {dlg?.t === 'travelers' && <TravelersDialog booking={b} onClose={() => setDlg(null)} onDone={onDone} />}
      {dlg?.t === 'doc' && <DocumentDialog booking={b} onClose={() => setDlg(null)} onDone={onDone} />}
      {dlg?.t === 'edit' && <EditBookingDialog booking={b} onClose={() => setDlg(null)} onDone={onDone} />}

      <ConfirmDialog open={confirm?.kind === 'cancelRefund'} onClose={() => setConfirm(null)} onConfirm={() => confirm?.kind === 'cancelRefund' && cancelRefund.mutate(confirm.id)} loading={cancelRefund.isPending} destructive title="Qaytarma ləğv edilsin?" description="Qaytarma qeydi ləğv ediləcək, ödənilmiş məbləğ dəyişməyəcək." confirmLabel="Ləğv et" cancelLabel="Geri" />
      <ConfirmDialog open={confirm?.kind === 'deleteDoc'} onClose={() => setConfirm(null)} onConfirm={() => confirm?.kind === 'deleteDoc' && deleteDoc.mutate(confirm.id)} loading={deleteDoc.isPending} destructive title="Sənəd silinsin?" description="Fayl bu rezervasiyadan silinəcək." confirmLabel="Sil" cancelLabel="Geri" />
    </div>
  );
}

export function BookingDetailPage() {
  const { id } = useParams();
  const q = useQuery({ queryKey: ['booking', id], queryFn: () => api.get<BookingDetail>(`${B}/bookings/${id}`), refetchInterval: 30_000 });
  if (q.isLoading) return <div className="mx-auto max-w-[1280px]"><Skeleton className="mb-6 h-14 w-1/2" /><div className="grid gap-6 xl:grid-cols-[1fr_360px]"><Skeleton className="h-[480px] w-full" /><Skeleton className="h-[480px] w-full" /></div></div>;
  if (q.isError || !q.data) {
    const nf = isApiError(q.error) && q.error.isNotFound;
    return <EmptyState kind={nf ? 'search' : 'error'} title={nf ? 'Rezervasiya tapılmadı' : undefined} description={nf ? 'Bu rezervasiya silinib və ya sizin şirkətə aid deyil.' : errorMessage(q.error)} action={<Button variant="secondary" onClick={() => void q.refetch()}>Yenidən yüklə</Button>} />;
  }
  return <Detail b={q.data} />;
}
