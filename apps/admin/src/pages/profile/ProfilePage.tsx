import { useMutation, useQuery } from '@tanstack/react-query';
import { Alert, Button, Card, ConfirmDialog, Dialog, Field, FormStack, Input, PageHeader, Skeleton, useToast } from '@aztrip/ui';
import { errorMessage } from '@aztrip/api';
import { KeyRound, LogOut, ShieldCheck, UserRound } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { StatusPill } from '../../components/StatusPill';
import { useAuth } from '../../auth/AuthProvider';
import { api, A as B } from '../../lib/api';
import { fieldErrors } from '../../lib/form';

function Section({ icon, title, hint, action, children }: { icon: ReactNode; title: string; hint?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <Card>
      <div className="mb-5 flex flex-wrap items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-control bg-[#FFEDD5] text-[#C2410C] [&>svg]:size-5" aria-hidden="true">{icon}</span>
        <div className="min-w-0 flex-1 basis-48"><h2 className="type-p-section text-fg">{title}</h2>{hint && <p className="type-p-body text-fg-2">{hint}</p>}</div>
        {action}
      </div>
      {children}
    </Card>
  );
}

// ------------------------------------------------------------------ personal data
function PersonalSection() {
  const { me, reload } = useAuth();
  const toast = useToast();
  const u = me!.user;
  const [name, setName] = useState(u.fullName);
  const [phone, setPhone] = useState(u.phone ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const dirty = name.trim() !== u.fullName || phone.trim() !== (u.phone ?? '');
  const save = useMutation({
    mutationFn: () => api.put(`${B}/auth/profile`, { fullName: name.trim(), phone: phone.trim() || null, locale: u.locale }),
    onSuccess: async () => { await reload(); toast.show({ tone: 'success', title: 'Profil saxlanıldı' }); setError(null); setErrors({}); },
    onError: (e) => { setErrors(fieldErrors(e)); setError(errorMessage(e)); },
  });
  const resend = useMutation({
    mutationFn: () => api.post(`${B}/auth/resend-verification`),
    onSuccess: () => toast.show({ tone: 'success', title: 'Təsdiq məktubu göndərildi' }),
    onError: (e) => toast.show({ tone: 'danger', title: errorMessage(e) }),
  });
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setErrors({ fullName: 'Ad tələb olunur' });
    setErrors({});
    save.mutate();
  }
  return (
    <Section icon={<UserRound />} title="Şəxsi məlumatlar" hint="Komandanız bu məlumatı görür.">
      <form onSubmit={submit} noValidate>
        <FormStack>
          {error && !Object.keys(errors).length && <Alert tone="danger">{error}</Alert>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Ad və soyad" error={errors.fullName} required><Input value={name} maxLength={160} onChange={(e) => setName(e.target.value)} /></Field>
            <Field label="Telefon" error={errors.phone}><Input type="tel" value={phone} maxLength={32} onChange={(e) => setPhone(e.target.value)} placeholder="+994 50 123 45 67" /></Field>
          </div>
          <Field label="E-poçt" helper="Giriş ünvanıdır, dəyişdirilə bilmir">
            <Input value={u.email} readOnly />
          </Field>
          <div className="flex flex-wrap items-center gap-3">
            {u.emailVerified ? <StatusPill tone="success" size="sm">E-poçt təsdiqlənib</StatusPill> : (
              <>
                <StatusPill tone="warning" size="sm">E-poçt təsdiqlənməyib</StatusPill>
                <Button variant="tertiary" size="sm" loading={resend.isPending} onClick={() => resend.mutate()}>Təsdiq məktubunu göndər</Button>
              </>
            )}
            <Button type="submit" className="ml-auto" loading={save.isPending} disabled={!dirty}>Saxla</Button>
          </div>
        </FormStack>
      </form>
    </Section>
  );
}

// ------------------------------------------------------------------ password
function PasswordSection() {
  const { logout } = useAuth();
  const toast = useToast();
  const [f, setF] = useState({ current: '', next: '', repeat: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const change = useMutation({
    mutationFn: () => api.post(`${B}/auth/change-password`, { currentPassword: f.current, newPassword: f.next }),
    onSuccess: async () => {
      toast.show({ tone: 'success', title: 'Parol dəyişdirildi', description: 'Təhlükəsizlik üçün bütün cihazlardan çıxış edildi. Yeni parolla daxil olun.', duration: 8000 });
      try { await logout(); } catch { /* the refresh token is already revoked by the server */ }
    },
    onError: (e) => { setErrors(fieldErrors(e)); setError(errorMessage(e)); },
  });
  function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const local: Record<string, string> = {};
    if (!f.current) local.currentPassword = 'Cari parolu daxil edin';
    if (f.next.length < 8 || !/[A-Za-zƏəİıÖöÜüÇçŞşĞğ]/.test(f.next) || !/\d/.test(f.next)) local.newPassword = 'Parol ən azı 8 simvol olmalı, həm hərf, həm rəqəm ehtiva etməlidir';
    if (f.next !== f.repeat) local.repeat = 'Parollar eyni deyil';
    setErrors(local);
    if (Object.keys(local).length === 0) change.mutate();
  }
  return (
    <Section icon={<KeyRound />} title="Parol" hint="Parolu dəyişəndən sonra bütün cihazlardan çıxış edilir.">
      <form onSubmit={submit} noValidate>
        <FormStack>
          {error && !Object.keys(errors).length && <Alert tone="danger">{error}</Alert>}
          <Field label="Cari parol" error={errors.currentPassword} required><Input type="password" autoComplete="current-password" value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Yeni parol" error={errors.newPassword ?? errors.password} required helper="Ən azı 8 simvol, hərf və rəqəm"><Input type="password" autoComplete="new-password" value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} /></Field>
            <Field label="Yeni parol, təkrar" error={errors.repeat} required><Input type="password" autoComplete="new-password" value={f.repeat} onChange={(e) => setF({ ...f, repeat: e.target.value })} /></Field>
          </div>
          <div className="flex justify-end"><Button type="submit" loading={change.isPending}>Parolu dəyiş</Button></div>
        </FormStack>
      </form>
    </Section>
  );
}

// ------------------------------------------------------------------ two-step verification
function EnableDialog({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [code, setCode] = useState('');
  const [qr, setQr] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const setup = useQuery({ queryKey: ['mfa', 'setup'], queryFn: () => api.post<{ secret: string; otpAuthUri: string }>(`${B}/auth/mfa/setup`), staleTime: Infinity, gcTime: 0, retry: false });
  useEffect(() => {
    if (!setup.data) return;
    let live = true;
    QRCode.toDataURL(setup.data.otpAuthUri, { width: 192, margin: 1 }).then((url) => { if (live) setQr(url); }, () => undefined);
    return () => { live = false; };
  }, [setup.data]);
  const enable = useMutation({
    mutationFn: () => api.post(`${B}/auth/mfa/enable`, { code: code.trim() }),
    onSuccess: () => { toast.show({ tone: 'success', title: 'İki mərhələli doğrulama aktivləşdirildi' }); onDone(); onClose(); },
    onError: (e) => setError(errorMessage(e)),
  });
  function submit(e: FormEvent) { e.preventDefault(); setError(null); if (/^\d{6}$/.test(code.trim())) enable.mutate(); else setError('6 rəqəmli kodu daxil edin'); }
  return (
    <Dialog open onClose={onClose} title="İki mərhələli doğrulamanı aktivləşdir" size="lg"
      footer={<><Button variant="secondary" onClick={onClose}>Ləğv et</Button><Button type="submit" form="mfa-enable" loading={enable.isPending} disabled={!setup.data}>Aktivləşdir</Button></>}>
      {setup.isError ? <Alert tone="danger">{errorMessage(setup.error)}</Alert> : !setup.data ? <Skeleton className="h-56 w-full" /> : (
        <form id="mfa-enable" onSubmit={submit} noValidate>
          <div className="grid gap-6 sm:grid-cols-[200px_minmax(0,1fr)]">
            <div className="flex flex-col items-center gap-2">
              <div className="flex size-[200px] items-center justify-center rounded-card border border-line bg-white p-1">{qr ? <img src={qr} alt="Authenticator tətbiqi üçün QR kod" className="size-full" /> : <Skeleton className="size-full" />}</div>
            </div>
            <FormStack>
              <ol className="type-p-body flex list-decimal flex-col gap-1.5 pl-5 text-fg-2">
                <li>Telefonunuzda Google Authenticator, Microsoft Authenticator və ya oxşar tətbiqi açın.</li>
                <li>QR kodu skan edin. Skan etmək olmursa, açarı əl ilə yazın.</li>
                <li>Tətbiqdəki 6 rəqəmli kodu aşağıya daxil edin.</li>
              </ol>
              <Field label="Gizli açar" helper="Bu açarı heç kimlə bölüşməyin"><Input readOnly value={setup.data.secret} className="num tracking-wider" onFocus={(e) => e.currentTarget.select()} /></Field>
              <Field label="Doğrulama kodu" error={error ?? undefined} required><Input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} autoFocus /></Field>
            </FormStack>
          </div>
        </form>
      )}
    </Dialog>
  );
}

function DisableDialog({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [f, setF] = useState({ password: '', code: '' });
  const [error, setError] = useState<string | null>(null);
  const disable = useMutation({
    mutationFn: () => api.post(`${B}/auth/mfa/disable`, { password: f.password, code: f.code.trim() }),
    onSuccess: () => { toast.show({ tone: 'success', title: 'İki mərhələli doğrulama söndürüldü' }); onDone(); onClose(); },
    onError: (e) => setError(errorMessage(e)),
  });
  function submit(e: FormEvent) { e.preventDefault(); setError(null); if (!f.password || !/^\d{6}$/.test(f.code.trim())) return setError('Parolu və 6 rəqəmli kodu daxil edin'); disable.mutate(); }
  return (
    <Dialog open onClose={onClose} title="İki mərhələli doğrulamanı söndür" description="Söndürəndən sonra hesab yalnız parolla qorunacaq."
      footer={<><Button variant="secondary" onClick={onClose}>Ləğv et</Button><Button type="submit" form="mfa-disable" variant="danger" loading={disable.isPending}>Söndür</Button></>}>
      <form id="mfa-disable" onSubmit={submit} noValidate>
        <FormStack>
          {error && <Alert tone="danger">{error}</Alert>}
          <Field label="Parol" required><Input type="password" autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoFocus /></Field>
          <Field label="Doğrulama kodu" required helper="Authenticator tətbiqindəki 6 rəqəmli kod"><Input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.replace(/\D/g, '') })} /></Field>
        </FormStack>
      </form>
    </Dialog>
  );
}

function MfaSection() {
  const { me, reload } = useAuth();
  const [dlg, setDlg] = useState<'enable' | 'disable' | null>(null);
  const on = me!.user.mfaEnabled;
  return (
    <Section icon={<ShieldCheck />} title="İki mərhələli doğrulama" hint="Girişdə paroldan əlavə telefondakı tətbiqin kodu tələb olunur."
      action={on ? <StatusPill tone="success">Aktivdir</StatusPill> : <StatusPill tone="warning">Söndürülüb</StatusPill>}>
      <p className="type-p-body mb-4 text-fg-2">{on ? 'Hesabınız iki mərhələli doğrulama ilə qorunur.' : 'Hesabınızı oğurlanmış paroldan qorumaq üçün aktivləşdirməyi məsləhət görürük.'}</p>
      {on ? <Button variant="secondary" onClick={() => setDlg('disable')}>Söndür</Button> : <Button onClick={() => setDlg('enable')}>Aktivləşdir</Button>}
      {dlg === 'enable' && <EnableDialog onClose={() => setDlg(null)} onDone={() => void reload()} />}
      {dlg === 'disable' && <DisableDialog onClose={() => setDlg(null)} onDone={() => void reload()} />}
    </Section>
  );
}

// ------------------------------------------------------------------ sessions
function SessionsSection() {
  const { logout } = useAuth();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const out = useMutation({
    mutationFn: () => api.post(`${B}/auth/logout-all`),
    onSuccess: async () => { toast.show({ tone: 'success', title: 'Bütün cihazlardan çıxış edildi' }); try { await logout(); } catch { /* already revoked */ } },
    onError: (e) => { setConfirm(false); toast.show({ tone: 'danger', title: errorMessage(e) }); },
  });
  return (
    <Section icon={<LogOut />} title="Sessiyalar" hint="Hesabınıza girişi olan bütün cihazlardan çıxın, məsələn, telefon itirdiyiniz halda.">
      <Button variant="secondary" onClick={() => setConfirm(true)}>Bütün cihazlardan çıx</Button>
      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} onConfirm={() => out.mutate()} loading={out.isPending} destructive title="Bütün cihazlardan çıxılsın?" description="Bu cihaz da daxil olmaqla bütün sessiyalar bağlanacaq. Yenidən daxil olmalı olacaqsınız." confirmLabel="Çıx" cancelLabel="Geri" />
    </Section>
  );
}

export function ProfilePage() {
  return (
    <div className="mx-auto w-full max-w-[820px]">
      <PageHeader title="Profil və təhlükəsizlik" description="Şəxsi məlumatlar, parol və hesabın qorunması." breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Profil' }]} />
      <div className="flex flex-col gap-6">
        <PersonalSection />
        <PasswordSection />
        <MfaSection />
        <SessionsSection />
      </div>
    </div>
  );
}
