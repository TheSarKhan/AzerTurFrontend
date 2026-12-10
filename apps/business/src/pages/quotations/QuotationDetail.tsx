import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, ConfirmDialog, Dialog, EmptyState, IconButton, Input, Menu, Skeleton, formatDate, formatDateTime, formatMoney, useToast, type MenuItem, Facts } from '@aztrip/ui';
import type { QuotationOption, QuotationSendResult, QuotationView } from '@aztrip/api';
import { errorMessage, isApiError } from '@aztrip/api';
import { ArrowLeft, Check, Copy, CopyPlus, Download, ExternalLink, FileText, MessageCircle, MoreHorizontal, Pencil, Phone, Mail, Send, Trash2, Undo2, UserRound, Link2, Clock, CalendarDays, Users, Hash, CalendarClock } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { StatusPill } from '../../components/StatusPill';
import { useAuth } from '../../auth/AuthProvider';
import { api, B } from '../../lib/api';
import { quotationStatusLabels } from '../../lib/labels';
import { downloadQuotationPdf, offerMessage, previewQuotationPdf, whatsappLink } from '../../lib/quotation';

const SENT_STATES = ['SENT', 'VIEWED', 'ACCEPTED', 'REJECTED', 'CONVERTED'];

function OptionCard({ o, currency, chosen }: { o: QuotationOption; currency: string; chosen: boolean }) {
  const dates = o.startDate ? (o.endDate && o.endDate !== o.startDate ? `${formatDate(o.startDate)} – ${formatDate(o.endDate)}` : formatDate(o.startDate)) : null;
  return (
    <Card padded={false} className={`overflow-hidden ${chosen ? 'ring-2 ring-success' : ''}`}>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line bg-[#FFF7ED] px-5 py-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="type-p-card text-fg">{o.title}</h3>
            {o.recommended && <StatusPill size="sm" tone="warning">Tövsiyə olunur</StatusPill>}
            {chosen && <StatusPill size="sm" tone="success">Müştəri bunu seçib</StatusPill>}
          </div>
          {(o.duration || dates || o.travelers) && <p className="type-caption mt-1 text-fg-2"><Facts items={[[Clock, o.duration], [CalendarDays, dates], [Users, o.travelers ? `${o.travelers} nəfər` : '']]} /></p>}
        </div>
        <p className="num text-lg font-bold text-primary">{formatMoney(o.total, currency)}</p>
      </div>
      {o.inclusions.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 px-5 pt-4">
          <span className="type-caption font-semibold text-primary">Daxildir</span>
          {o.inclusions.map((x) => <span key={x} className="inline-flex items-center gap-1 rounded-full bg-[#FFEDD5] px-3 py-1 text-sm text-[#9A3412]"><Check size={13} aria-hidden="true" />{x}</span>)}
        </div>
      )}
      {o.description && <p className="type-p-body whitespace-pre-line break-words px-5 pt-4 text-fg-2">{o.description}</p>}
      <div className="max-w-full overflow-x-auto">
        <table className="w-full min-w-[420px] text-sm">
          <thead><tr className="border-b border-line text-left text-muted"><th className="px-5 py-2 font-medium">Təsvir</th><th className="px-3 py-2 text-right font-medium">Say</th><th className="px-3 py-2 text-right font-medium">Vahid qiymət</th><th className="px-5 py-2 text-right font-medium">Məbləğ</th></tr></thead>
          <tbody>
            {o.items.map((i, idx) => (
              <tr key={idx} className="border-b border-line last:border-0">
                <td className="px-5 py-2.5 text-fg">{i.description}</td>
                <td className="num px-3 py-2.5 text-right text-fg-2">{i.quantity}</td>
                <td className="num whitespace-nowrap px-3 py-2.5 text-right text-fg-2">{formatMoney(i.unitPrice, currency)}</td>
                <td className="num whitespace-nowrap px-5 py-2.5 text-right font-medium text-fg">{formatMoney(i.total, currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

/** Shown right after sending (or re-issuing the link): copy the link, open WhatsApp, or take the PDF. */
function ShareDialog({ q, url, onClose }: { q: QuotationView; url: string; onClose: () => void }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const message = offerMessage({ customerName: q.customerName, brandName: q.brand.name, title: q.title, validUntil: q.validUntil }, url, formatDate);
  const wa = whatsappLink(q.customerPhone, message);
  const pdf = useMutation({ mutationFn: () => downloadQuotationPdf(q.id), onError: (e) => toast.show({ tone: 'danger', title: 'PDF yüklənmədi', description: errorMessage(e) }) });

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.show({ tone: 'warning', title: 'Kopyalamaq alınmadı', description: 'Linki sahədən əl ilə seçib kopyalayın.' });
    }
  }

  return (
    <Dialog open onClose={onClose} title="Təklifi müştəriyə göndərin" description={`${q.customerName} üçün təklif hazırdır. Linki istədiyiniz kanaldan göndərə bilərsiniz.`} footer={<Button onClick={onClose}>Hazırdır</Button>}>
      <div className="flex flex-col gap-5">
        <div>
          <p className="type-label mb-1.5 text-fg">Müştəri üçün keçid</p>
          <div className="flex gap-2">
            <Input aria-label="Təklif keçidi" readOnly value={url} onFocus={(e) => e.currentTarget.select()} className="min-w-0 flex-1" />
            <Button variant="secondary" iconStart={copied ? <Check size={16} /> : <Copy size={16} />} onClick={() => void copy()}>{copied ? 'Kopyalandı' : 'Kopyala'}</Button>
          </div>
          <p className="type-caption mt-1.5 text-muted">Müştəri keçiddə variantlara baxır, PDF yükləyir və təklifi qəbul ya rədd edir.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <a href={wa} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center justify-center gap-2 rounded-control border border-line-input bg-white px-4 text-sm font-semibold text-fg hover:bg-page-alt">
            <MessageCircle size={18} aria-hidden="true" />WhatsApp-da göndər
          </a>
          <Button variant="secondary" iconStart={<Download size={18} />} loading={pdf.isPending} onClick={() => pdf.mutate()}>PDF yüklə</Button>
        </div>
        {!q.customerPhone && <Alert tone="info">Müştərinin telefonu yoxdur. WhatsApp açılanda kontaktı özünüz seçəcəksiniz.</Alert>}
        <p className="type-caption text-muted">Bu keçid yalnız indi göstərilir. Sonra lazım olsa, təklif səhifəsindən yeni keçid yarada bilərsiniz.</p>
      </div>
    </Dialog>
  );
}

function Detail({ q }: { q: QuotationView }) {
  const { can } = useAuth();
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const [share, setShare] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<'delete' | 'withdraw' | 'relink' | 'convert' | null>(null);
  const status = quotationStatusLabels[q.status];
  const sent = SENT_STATES.includes(q.status);

  const refresh = (next: QuotationView) => { qc.setQueryData(['quotations', q.id], next); void qc.invalidateQueries({ queryKey: ['quotations', 'list'] }); };
  const fail = (title: string) => (e: unknown) => { setConfirm(null); toast.show({ tone: 'danger', title, description: errorMessage(e) }); };

  const send = useMutation({
    mutationFn: () => api.post<QuotationSendResult>(`${B}/quotations/${q.id}/send`),
    onSuccess: (r) => { refresh(r.quotation); setShare(r.shareUrl); toast.show({ tone: 'success', title: 'Təklifin keçidi hazırdır', description: 'Status "Göndərilib" oldu. Keçidi müştəriyə özünüz göndərin.' }); },
    onError: fail('Təklif göndərilmədi'),
  });
  const relink = useMutation({
    mutationFn: () => api.post<QuotationSendResult>(`${B}/quotations/${q.id}/link`),
    onSuccess: (r) => { setConfirm(null); refresh(r.quotation); setShare(r.shareUrl); },
    onError: fail('Yeni keçid yaradılmadı'),
  });
  const withdraw = useMutation({
    mutationFn: () => api.post<QuotationView>(`${B}/quotations/${q.id}/withdraw`),
    onSuccess: (r) => { setConfirm(null); refresh(r); toast.show({ tone: 'success', title: 'Təklif geri çəkildi', description: 'Keçid artıq işləmir. Təklifi redaktə edib yenidən göndərə bilərsiniz.' }); },
    onError: fail('Təklif geri çəkilmədi'),
  });
  const duplicate = useMutation({
    mutationFn: () => api.post<QuotationView>(`${B}/quotations/${q.id}/duplicate`),
    onSuccess: (r) => { void qc.invalidateQueries({ queryKey: ['quotations', 'list'] }); toast.show({ tone: 'success', title: `Kopya yaradıldı: ${r.code}` }); nav(`/quotations/${r.id}`); },
    onError: fail('Kopya yaradılmadı'),
  });
  const remove = useMutation({
    mutationFn: () => api.delete(`${B}/quotations/${q.id}`),
    onSuccess: () => { qc.removeQueries({ queryKey: ['quotations', q.id] }); void qc.invalidateQueries({ queryKey: ['quotations', 'list'] }); toast.show({ tone: 'success', title: 'Təklif silindi' }); nav('/quotations', { replace: true }); },
    onError: fail('Təklif silinmədi'),
  });
  const convert = useMutation({
    mutationFn: () => api.post<{ id: string }>(`${B}/quotations/${q.id}/convert`, { initialStatus: 'CONFIRMED' }),
    onSuccess: (b) => { void qc.invalidateQueries({ queryKey: ['quotations'] }); void qc.invalidateQueries({ queryKey: ['bookings'] }); toast.show({ tone: 'success', title: 'Rezervasiya yaradıldı' }); nav(`/bookings/${b.id}`); },
    onError: fail('Rezervasiya yaradılmadı'),
  });
  const preview = useMutation({ mutationFn: () => previewQuotationPdf(q.id), onError: fail('PDF açılmadı') });
  const download = useMutation({ mutationFn: () => downloadQuotationPdf(q.id), onError: fail('PDF yüklənmədi') });

  const menu: MenuItem[] = [];
  if (can('quotations.create')) menu.push({ label: 'Kopyasını yarat', icon: <CopyPlus size={16} />, onSelect: () => duplicate.mutate() });
  if (sent && can('quotations.send') && ['SENT', 'VIEWED'].includes(q.status)) menu.push({ label: 'Geri çək', icon: <Undo2 size={16} />, onSelect: () => setConfirm('withdraw') });
  if (q.status === 'DRAFT' && can('quotations.delete')) menu.push({ label: 'Sil', icon: <Trash2 size={16} />, destructive: true, onSelect: () => setConfirm('delete') });

  const decisionTone = q.status === 'ACCEPTED' || q.status === 'CONVERTED' ? 'success' : q.status === 'REJECTED' ? 'danger' : undefined;
  const timeline: [string, string | null][] = [['Yaradılıb', q.createdAt], ['Göndərilib', q.sentAt], ['Baxılıb', q.viewedAt], ['Cavab verilib', q.decidedAt]];

  return (
    <div className="mx-auto w-full max-w-[1280px]">
      <header className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-3">
        <Link to="/quotations" aria-label="Təkliflərə qayıt" className="flex size-11 shrink-0 items-center justify-center rounded-control border border-line-input bg-white text-fg-2 hover:bg-page-alt"><ArrowLeft size={18} /></Link>
        <div className="min-w-0 flex-1 basis-72">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="type-p-title truncate text-fg">{q.title}</h1>
            <StatusPill tone={status?.tone}>{status?.label ?? q.status}</StatusPill>
          </div>
          <p className="type-p-body mt-0.5 text-fg-2"><Facts items={[[Hash, <span className="num font-semibold">{q.code}</span>], [UserRound, q.customerName], [CalendarClock, q.validUntil ? `${formatDate(q.validUntil)} tarixinədək etibarlıdır` : '']]} /></p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="secondary" iconStart={<FileText size={18} />} loading={preview.isPending} onClick={() => preview.mutate()}>PDF-ə bax</Button>
          <Button variant="secondary" iconStart={<Download size={18} />} loading={download.isPending} onClick={() => download.mutate()}>PDF yüklə</Button>
          {q.status === 'DRAFT' && can('quotations.update') && <Button variant="secondary" iconStart={<Pencil size={18} />} onClick={() => nav(`/quotations/${q.id}/edit`)}>Redaktə et</Button>}
          {['DRAFT', 'EXPIRED'].includes(q.status) && can('quotations.send') && <Button iconStart={<Send size={18} />} loading={send.isPending} onClick={() => send.mutate()}>{q.status === 'EXPIRED' ? 'Yenidən göndər' : 'Göndər'}</Button>}
          {sent && can('quotations.send') && <Button variant={q.status === 'SENT' || q.status === 'VIEWED' ? 'primary' : 'secondary'} iconStart={<Link2 size={18} />} onClick={() => setConfirm('relink')}>Paylaş</Button>}
          {q.status === 'ACCEPTED' && can('quotations.update') && can('bookings.create') && <Button iconStart={<Check size={18} />} onClick={() => setConfirm('convert')}>Rezervasiyaya çevir</Button>}
          {menu.length > 0 && <Menu label="Təklif əməliyyatları" items={menu} trigger={<IconButton label="Digər əməliyyatlar" variant="bordered"><MoreHorizontal size={20} /></IconButton>} />}
        </div>
      </header>

      {q.status === 'EXPIRED' && <Alert tone="warning" className="mb-6">Təklifin müddəti bitib. Yenidən göndərəndə yeni müddət verilir.</Alert>}
      {(q.status === 'ACCEPTED' || q.status === 'REJECTED' || q.status === 'CONVERTED') && (
        <Alert tone={decisionTone === 'danger' ? 'danger' : 'success'} className="mb-6" title={q.status === 'REJECTED' ? 'Müştəri təklifdən imtina edib' : 'Müştəri təklifi qəbul edib'}>
          {q.decisionNote ? `Müştərinin qeydi: ${q.decisionNote}` : q.status === 'REJECTED' ? 'Səbəb göstərilməyib.' : 'Qəbul rezervasiya demək deyil: müştəri ilə razılaşıb rezervasiyanı yaradın.'}
          {q.bookingId && <> <Link className="font-semibold underline" to={`/bookings/${q.bookingId}`}>Rezervasiyaya keç</Link></>}
        </Alert>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-6">
          {q.options.map((o) => <OptionCard key={o.id} o={o} currency={q.currency} chosen={q.selectedOptionId === o.id} />)}
          {q.notes && <Card><h2 className="type-p-card mb-2 text-fg">Qeydlər</h2><p className="type-p-body whitespace-pre-line break-words text-fg-2">{q.notes}</p></Card>}
          {q.terms && <Card><h2 className="type-p-card mb-2 text-fg">Şərtlər</h2><p className="type-p-body whitespace-pre-line break-words text-fg-2">{q.terms}</p></Card>}
        </div>

        <aside className="flex min-w-0 flex-col gap-6">
          <Card>
            <div className="mb-4 flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-control bg-[#FFEDD5] text-[#C2410C]" aria-hidden="true"><UserRound size={20} /></span><h2 className="type-p-card text-fg">Müştəri</h2></div>
            <p className="mb-3 font-medium text-fg">{q.customerName}</p>
            <ul className="flex flex-col gap-2.5 text-sm">
              <li>{q.customerPhone ? <a href={`tel:${q.customerPhone}`} className="num inline-flex items-center gap-2.5 text-fg hover:text-primary"><Phone size={16} className="text-muted" aria-hidden="true" />{q.customerPhone}</a> : <span className="inline-flex items-center gap-2.5 text-fg-2"><Phone size={16} className="text-muted" aria-hidden="true" />Telefon göstərilməyib</span>}</li>
              <li>{q.customerEmail ? <a href={`mailto:${q.customerEmail}`} className="inline-flex items-center gap-2.5 break-all text-fg hover:text-primary"><Mail size={16} className="shrink-0 text-muted" aria-hidden="true" />{q.customerEmail}</a> : <span className="inline-flex items-center gap-2.5 text-fg-2"><Mail size={16} className="text-muted" aria-hidden="true" />E-poçt göstərilməyib</span>}</li>
            </ul>
            {can('customers.view') && <Link to={`/customers/${q.customerId}`} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">Müştəri kartı<ExternalLink size={14} aria-hidden="true" /></Link>}
          </Card>
          <Card>
            <h2 className="type-p-card mb-3 text-fg">Gedişat</h2>
            <ol className="flex flex-col gap-2.5 text-sm">
              {timeline.map(([label, at]) => (
                <li key={label} className="flex justify-between gap-4"><span className={at ? 'text-fg-2' : 'text-muted'}>{label}</span><span className={at ? 'num text-right font-medium text-fg' : 'text-muted'}>{at ? formatDateTime(at) : '—'}</span></li>
              ))}
            </ol>
          </Card>
        </aside>
      </div>

      {share && <ShareDialog q={q} url={share} onClose={() => setShare(null)} />}
      <ConfirmDialog open={confirm === 'relink'} onClose={() => setConfirm(null)} onConfirm={() => relink.mutate()} loading={relink.isPending} title="Yeni keçid yaradılsın?" confirmLabel="Yeni keçid yarat" cancelLabel="Geri"
        description="Təhlükəsizlik üçün köhnə keçid saxlanmır. Yeni keçid yaradılanda əvvəl göndərdiyiniz keçid işləməyəcək, müştəriyə yenisini göndərməlisiniz." />
      <ConfirmDialog open={confirm === 'withdraw'} onClose={() => setConfirm(null)} onConfirm={() => withdraw.mutate()} loading={withdraw.isPending} destructive title="Təklif geri çəkilsin?" confirmLabel="Geri çək" cancelLabel="Geri"
        description="Keçid işləməyəcək və təklif qaralama olacaq. Redaktə edib yenidən göndərə bilərsiniz." />
      <ConfirmDialog open={confirm === 'delete'} onClose={() => setConfirm(null)} onConfirm={() => remove.mutate()} loading={remove.isPending} destructive title="Təklif silinsin?" confirmLabel="Sil" cancelLabel="Geri" description={`"${q.title}" qaralaması həmişəlik silinəcək.`} />
      <ConfirmDialog open={confirm === 'convert'} onClose={() => setConfirm(null)} onConfirm={() => convert.mutate()} loading={convert.isPending} title="Rezervasiya yaradılsın?" confirmLabel="Rezervasiya yarat" cancelLabel="Geri"
        description="Müştərinin seçdiyi variant əsasında təsdiqlənmiş rezervasiya yaradılacaq. Ödəniş ayrıca qeyd olunur." />
    </div>
  );
}

export function QuotationDetailPage() {
  const { id } = useParams();
  const q = useQuery({ queryKey: ['quotations', id], queryFn: () => api.get<QuotationView>(`${B}/quotations/${id}`), refetchInterval: 60_000 });
  if (q.isLoading) return <div className="mx-auto max-w-[1280px]"><Skeleton className="mb-6 h-14 w-1/2" /><Skeleton className="h-64 w-full" /></div>;
  if (q.isError || !q.data) {
    const nf = isApiError(q.error) && q.error.isNotFound;
    return <EmptyState kind={nf ? 'search' : 'error'} title={nf ? 'Təklif tapılmadı' : undefined} description={nf ? 'Bu təklif silinib və ya sizin şirkətə aid deyil.' : errorMessage(q.error)} action={<Button variant="secondary" onClick={() => void q.refetch()}>Yenidən yüklə</Button>} />;
  }
  return <Detail q={q.data} />;
}
