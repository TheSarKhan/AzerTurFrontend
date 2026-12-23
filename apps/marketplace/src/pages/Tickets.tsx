import { useQuery } from '@tanstack/react-query';
import { errorMessage, isApiError } from '@aztrip/api';
import { Building2, CalendarDays, Check, Copy, Hash, Printer, Ticket, User } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { Facts } from '../components/Facts';
import { Crumb, Empty, ErrorBox, Skeleton, useTitle } from '../components/ui';
import { api, P } from '../lib/api';
import { dateLong } from '../lib/format';

type Item = { id: string; code: string; seq: number; holderName: string | null; status: 'ISSUED' | 'USED' | 'VOID'; usedAt: string | null };
type SetData = { title: string; company: string; serviceDate: string | null; serviceEndDate: string | null; contactName: string; tickets: Item[] };
type OneData = { title: string; company: string; serviceDate: string | null; serviceEndDate: string | null; holderName: string | null; bookingCode: string; seq: number; total: number; status: Item['status'] };

const STATUS: Record<Item['status'], string> = { ISSUED: 'İşlək', USED: 'İstifadə olunub', VOID: 'Ləğv edilib' };

/** What the QR carries: this ticket's own link, so a phone camera opens it and the scanner reads the code from it. */
const qrLink = (code: string) => `${window.location.origin}/t/${code}`;

function Qr({ code, dim }: { code: string; dim: boolean }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    let live = true;
    QRCode.toDataURL(qrLink(code), { margin: 1, width: 480, errorCorrectionLevel: 'M' }).then((u) => live && setSrc(u), () => {});
    return () => { live = false; };
  }, [code]);
  return src ? <img className={'ticket-qr' + (dim ? ' dim' : '')} src={src} alt="QR bilet" width={240} height={240} /> : <Skeleton style={{ width: 240, height: 240 }} />;
}

function dates(a: string | null, b: string | null) {
  if (!a) return null;
  return b && b !== a ? `${dateLong(a)} – ${dateLong(b)}` : dateLong(a);
}

function Card({ t, link }: { t: Item; link?: boolean }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(qrLink(t.code));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };
  return (
    <article className={'ticket-card ' + t.status.toLowerCase()}>
      <Qr code={t.code} dim={t.status !== 'ISSUED'} />
      <strong>{t.holderName || `Bilet ${t.seq}`}</strong>
      <span className="ticket-status">{STATUS[t.status]}</span>
      {link && t.status === 'ISSUED' && (
        <button className="outline" onClick={() => void copy()}>{copied ? <Check size={16} /> : <Copy size={16} />}{copied ? 'Köçürüldü' : 'Bu bileti göndər (link)'}</button>
      )}
    </article>
  );
}

function Missing() {
  return <main className="shell page-content"><Empty image="error-404" title="Bilet tapılmadı" copy="Keçid düzgün deyil və ya bilet ləğv edilib." to="/" action="Ana səhifə" /></main>;
}

/** All tickets of one booking, from the link in the e-mail. */
export function TicketSetPage() {
  const { key = '' } = useParams();
  const q = useQuery({ queryKey: ['ticket-set', key], queryFn: () => api.get<SetData>(`${P}/tickets/sets/${key}`), retry: false });
  useTitle(q.data?.title);
  if (isApiError(q.error) && q.error.status === 404) return <Missing />;
  if (q.isError) return <main className="shell page-content"><ErrorBox message={errorMessage(q.error)} onRetry={() => void q.refetch()} /></main>;
  if (!q.data) return <main className="shell page-content"><Skeleton style={{ height: 320 }} /></main>;
  const d = q.data;
  return (
    <main className="shell page-content">
      <Crumb items={[['Biletlər']]} />
      <div className="extra-heading">
        <h1>{d.title}</h1>
        <p><Facts items={[[Building2, d.company], ...(dates(d.serviceDate, d.serviceEndDate) ? ([[CalendarDays, dates(d.serviceDate, d.serviceEndDate)]] as [typeof CalendarDays, string][]) : []), [User, d.contactName], [Ticket, `${d.tickets.length} bilet`]]} /></p>
        <p>Girişdə QR kodu göstərin. Hər bilet bir nəfər üçündür və yalnız bir dəfə keçir.</p>
      </div>
      <div className="inline-actions no-print" style={{ marginBottom: 20 }}><button className="outline" onClick={() => window.print()}><Printer size={16} />Çap et</button></div>
      <div className="ticket-grid">{d.tickets.map((t) => <Card key={t.id} t={t} link />)}</div>
    </main>
  );
}

/** One ticket on its own page, what a guest gets when it is passed on. */
export function TicketPage() {
  const { code = '' } = useParams();
  const q = useQuery({ queryKey: ['ticket', code], queryFn: () => api.get<OneData>(`${P}/tickets/${code}`), retry: false, refetchInterval: 15_000 });
  useTitle(q.data?.title);
  if (isApiError(q.error) && q.error.status === 404) return <Missing />;
  if (q.isError) return <main className="shell page-content"><ErrorBox message={errorMessage(q.error)} onRetry={() => void q.refetch()} /></main>;
  if (!q.data) return <main className="shell page-content"><Skeleton style={{ height: 320 }} /></main>;
  const d = q.data;
  return (
    <main className="shell page-content">
      <div className="ticket-single">
        <h1>{d.title}</h1>
        <p><Facts items={[[Building2, d.company], ...(dates(d.serviceDate, d.serviceEndDate) ? ([[CalendarDays, dates(d.serviceDate, d.serviceEndDate)]] as [typeof CalendarDays, string][]) : []), [Hash, `${d.seq}/${d.total}`]]} /></p>
        <Card t={{ id: code, code, seq: d.seq, holderName: d.holderName, status: d.status, usedAt: null }} />
        <p className="help-line">Girişdə bu QR kodu göstərin. Bilet yalnız bir dəfə keçir.</p>
      </div>
    </main>
  );
}
