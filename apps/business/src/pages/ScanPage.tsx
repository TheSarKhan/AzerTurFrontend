import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Input, formatDate, formatDateTime } from '@aztrip/ui';
import { errorMessage } from '@aztrip/api';
import { Building2, CalendarDays, Camera, CameraOff, CheckCircle2, TriangleAlert, Users, XCircle } from 'lucide-react';
import jsQR from 'jsqr';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, B } from '../lib/api';

type Ticket = { code: string; seq: number; total: number; holderName: string | null; bookingCode: string; bookingId: string; title: string; serviceDate: string | null; contactName: string; people: number; usedAt: string | null; bookingUsed: number; bookingTotal: number };
type Result = { result: 'OK' | 'ALREADY_USED' | 'VOID' | 'NOT_FOUND'; message: string; warning: string | null; ticket: Ticket | null };
type Log = { at: string; result: Result['result']; title: string | null; holderName: string | null; seq: number; by: string | null };

const LOG_LABEL: Record<Result['result'], string> = { OK: 'Daxil oldu', ALREADY_USED: 'Artıq istifadə olunub', VOID: 'Ləğv edilmiş bilet', NOT_FOUND: 'Tanınmadı' };

function ResultPanel({ r, onNext }: { r: Result; onNext: () => void }) {
  const ok = r.result === 'OK';
  const tone = ok ? (r.warning ? 'bg-[#FEF3C7] text-[#92400E]' : 'bg-[#DCFCE7] text-[#166534]') : 'bg-[#FEE2E2] text-[#991B1B]';
  const t = r.ticket;
  return (
    <div role="alert" className={`rounded-card p-5 ${tone}`}>
      <div className="flex items-center gap-3">
        {ok ? (r.warning ? <TriangleAlert size={36} aria-hidden="true" /> : <CheckCircle2 size={36} aria-hidden="true" />) : <XCircle size={36} aria-hidden="true" />}
        <p className="text-2xl font-bold leading-tight">{r.message}</p>
      </div>
      {r.warning && <p className="mt-2 text-base font-semibold">{r.warning}</p>}
      {t && (
        <div className="mt-4 grid gap-1.5 text-base">
          <p className="text-lg font-bold">{t.holderName || `Bilet ${t.seq}`}</p>
          <p className="inline-flex items-center gap-2"><Building2 size={16} aria-hidden="true" />{t.title}</p>
          {t.serviceDate && <p className="inline-flex items-center gap-2"><CalendarDays size={16} aria-hidden="true" />{formatDate(t.serviceDate)}</p>}
          <p className="inline-flex items-center gap-2"><Users size={16} aria-hidden="true" />{t.contactName}, bilet {t.seq}/{t.total}, {t.bookingUsed}/{t.bookingTotal} daxil olub</p>
          {r.result === 'ALREADY_USED' && t.usedAt && <p className="font-semibold">İlk giriş: {formatDateTime(t.usedAt)}</p>}
        </div>
      )}
      <Button className="mt-4" size="lg" variant="secondary" onClick={onNext}>Növbəti bilet</Button>
    </div>
  );
}

/** The door scanner: the phone camera reads the QR, the server decides. Works on any phone, no app to install. */
export function ScanPage() {
  const qc = useQueryClient();
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const busy = useRef(false);
  const [camera, setCamera] = useState<'idle' | 'on' | 'denied'>('idle');
  const [result, setResult] = useState<Result | null>(null);
  const [manual, setManual] = useState('');
  const log = useQuery({ queryKey: ['scan-log'], queryFn: () => api.get<Log[]>(`${B}/tickets/scans?limit=15`) });

  const scan = useMutation({
    mutationFn: (code: string) => api.post<Result>(`${B}/tickets/scan`, { code }),
    onSuccess: (r) => {
      setResult(r);
      navigator.vibrate?.(r.result === 'OK' ? 80 : [200, 100, 200]);
      void qc.invalidateQueries({ queryKey: ['scan-log'] });
    },
    onError: () => { busy.current = false; },
  });

  const next = useCallback(() => { setResult(null); busy.current = false; }, []);

  // a good scan clears itself, so the queue at the door keeps moving; a refusal waits for the person at the door
  useEffect(() => {
    if (result?.result !== 'OK' || result.warning) return;
    const t = setTimeout(next, 2500);
    return () => clearTimeout(t);
  }, [result, next]);

  useEffect(() => {
    if (camera !== 'on') return;
    let stream: MediaStream | undefined;
    let raf = 0;
    let stopped = false;
    let last = 0;
    const tick = (now: number) => {
      if (stopped) return;
      raf = requestAnimationFrame(tick);
      const v = video.current;
      const c = canvas.current;
      if (!v || !c || busy.current || v.readyState < 2 || now - last < 120) return;
      last = now;
      const w = Math.min(v.videoWidth, 640);
      const h = Math.round((v.videoHeight / v.videoWidth) * w);
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(v, 0, 0, w, h);
      const hit = jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' });
      if (hit?.data) {
        busy.current = true;
        scan.mutate(hit.data);
      }
    };
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
      .then((s) => {
        if (stopped) { s.getTracks().forEach((t) => t.stop()); return; }
        stream = s;
        if (video.current) { video.current.srcObject = s; void video.current.play(); }
        raf = requestAnimationFrame(tick);
      })
      .catch(() => setCamera('denied'));
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera]);

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <div>
        <h1 className="type-p-title text-fg">Bilet skaneri</h1>
        <p className="type-p-body text-fg-2">Müştərinin QR kodunu kameraya göstərin.</p>
      </div>

      {result ? (
        <ResultPanel r={result} onNext={next} />
      ) : camera === 'on' ? (
        <div className="overflow-hidden rounded-card bg-black">
          <video ref={video} playsInline muted className="aspect-square w-full object-cover" />
          <canvas ref={canvas} className="hidden" />
        </div>
      ) : (
        <Card>
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            {camera === 'denied' ? <CameraOff size={36} className="text-muted" aria-hidden="true" /> : <Camera size={36} className="text-muted" aria-hidden="true" />}
            <p className="type-p-body text-fg-2">{camera === 'denied' ? 'Kameraya icazə verilməyib. Brauzer ayarlarından icazə verin və ya kodu əl ilə yazın.' : 'Skanı başlatmaq üçün kameranı açın.'}</p>
            <Button size="lg" onClick={() => setCamera('on')}>{camera === 'denied' ? 'Yenidən yoxla' : 'Kameranı aç'}</Button>
          </div>
        </Card>
      )}

      {camera === 'on' && !result && <Button variant="secondary" onClick={() => setCamera('idle')}>Kameranı bağla</Button>}

      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (manual.trim()) { busy.current = true; scan.mutate(manual.trim()); setManual(''); } }}>
        <div className="min-w-0 flex-1"><Input value={manual} onChange={(e) => setManual(e.target.value)} placeholder="Kodu və ya linki əl ilə yazın" aria-label="Bilet kodu" /></div>
        <Button type="submit" variant="secondary" loading={scan.isPending}>Yoxla</Button>
      </form>
      {scan.isError && <p className="text-sm text-danger">{errorMessage(scan.error)}</p>}

      {log.data && log.data.length > 0 && (
        <Card>
          <h2 className="type-p-card mb-3 text-fg">Son skanlar</h2>
          <ul className="divide-y divide-line text-sm">
            {log.data.map((l, i) => (
              <li key={i} className="flex items-center gap-3 py-2">
                <span className={`w-36 shrink-0 font-semibold ${l.result === 'OK' ? 'text-[#166534]' : 'text-danger'}`}>{LOG_LABEL[l.result]}</span>
                <span className="min-w-0 flex-1 truncate text-fg-2">{l.holderName || (l.title ? `${l.title}, bilet ${l.seq}` : '')}</span>
                <span className="num shrink-0 text-muted">{formatDateTime(l.at)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
