import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, ConfirmDialog, DataTable, Dialog, Facts, Field, Input, PageHeader, Pagination, SearchInput, Select, Toolbar, formatDate, formatDateTime, useDebounced, useToast, type Column } from '@aztrip/ui';
import type { Page } from '@aztrip/api';
import { errorMessage } from '@aztrip/api';
import { Ban, Building2, CalendarDays, Copy, KeyRound, LogIn, LogOut, Mail, MailCheck, Pencil, Phone, Send, ShieldCheck, Trash2, UserCheck, Wand2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../../auth/AuthProvider';
import { FormDialog, useSubmit } from '../../components/FormDialog';
import { StatusPill } from '../../components/StatusPill';
import { generatePassword, passwordProblem } from '../../lib/password';
import { api, A } from '../../lib/api';
import type { AccountRow } from '../../lib/types';

const TYPES: Record<AccountRow['type'], string> = { CUSTOMER: 'Müştəri', BUSINESS: 'Şirkət əməkdaşı', ADMIN: 'Admin' };
const STATUS = {
  ACTIVE: { label: 'Aktiv', tone: 'success' },
  DISABLED: { label: 'Bloklanıb', tone: 'danger' },
  PENDING_VERIFICATION: { label: 'Təsdiq gözləyir', tone: 'warning' },
} as const;

type Confirm = 'reset' | 'verify' | 'block' | 'unblock' | 'logout' | 'delete';

const CONFIRM: Record<Confirm, { title: string; text: (u: AccountRow) => string; button: string; done: string; destructive?: boolean; run: (u: AccountRow) => Promise<unknown> }> = {
  reset: { title: 'Parol bərpası linki göndərilsin?', text: (u) => `${u.email} ünvanına 15 dəqiqə etibarlı keçid gedəcək.`, button: 'Göndər', done: 'Keçid göndərildi', run: (u) => api.post(`${A}/users/${u.id}/password-reset`) },
  verify: { title: 'E-poçt təsdiqlənsin?', text: (u) => `${u.email} ünvanının bu şəxsə aid olduğuna əminsinizsə təsdiqləyin.`, button: 'Təsdiqlə', done: 'E-poçt təsdiqləndi', run: (u) => api.post(`${A}/users/${u.id}/verify-email`) },
  block: { title: 'Hesab bloklansın?', text: (u) => `${u.fullName} daxil ola bilməyəcək və açıq sessiyaları bağlanacaq.`, button: 'Blokla', done: 'Hesab bloklandı', destructive: true, run: (u) => api.put(`${A}/users/${u.id}/status`, { status: 'DISABLED' }) },
  unblock: { title: 'Blok götürülsün?', text: (u) => `${u.fullName} yenidən daxil ola biləcək.`, button: 'Blokdan çıxar', done: 'Blok götürüldü', run: (u) => api.put(`${A}/users/${u.id}/status`, { status: 'ACTIVE' }) },
  logout: { title: 'Bütün cihazlardan çıxarılsın?', text: (u) => `${u.fullName} yenidən daxil olmalı olacaq.`, button: 'Çıxar', done: 'Sessiyalar bağlandı', run: (u) => api.post(`${A}/users/${u.id}/logout`) },
  delete: { title: 'Hesab silinsin?', text: (u) => `${u.fullName} (${u.email}) silinəcək, bu geri qaytarılmır. Rezervasiya tarixçəsi saxlanılır, e-poçt ünvanı yenidən qeydiyyata açılır.`, button: 'Sil', done: 'Hesab silindi', destructive: true, run: (u) => api.delete(`${A}/users/${u.id}`) },
};

function PasswordDialog({ user, onClose, onDone }: { user: AccountRow; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [password, setPassword] = useState('');
  const problem = password ? passwordProblem(password) : undefined;
  const { m, error, errors, run } = useSubmit(() => api.post(`${A}/users/${user.id}/password`, { password }), () => { toast.show({ tone: 'success', title: 'Parol dəyişdirildi' }); onDone(); });
  const copy = () => void navigator.clipboard.writeText(password).then(() => toast.show({ tone: 'success', title: 'Parol kopyalandı' }), () => toast.show({ tone: 'danger', title: 'Kopyalanmadı' }));
  return (
    <FormDialog title="Yeni parol təyin et" description={user.email} onClose={onClose} formId="user-password" onSubmit={(e) => run(e, Boolean(password) && !problem)} loading={m.isPending} submitLabel="Parolu dəyiş" error={error}>
      <Field label="Yeni parol" required error={errors.password ?? problem} helper="Ən azı 8 simvol, hərf və rəqəm. Saxlamazdan əvvəl kopyalayın: sonradan görünməyəcək.">
        <Input value={password} autoComplete="off" spellCheck={false} maxLength={72} onChange={(e) => setPassword(e.target.value)} autoFocus />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" size="sm" iconStart={<Wand2 size={16} />} onClick={() => setPassword(generatePassword())}>Parol yarat</Button>
        <Button type="button" variant="secondary" size="sm" iconStart={<Copy size={16} />} disabled={!password} onClick={copy}>Kopyala</Button>
      </div>
    </FormDialog>
  );
}

function EditDialog({ user, onClose, onDone }: { user: AccountRow; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [f, setF] = useState({ fullName: user.fullName, email: user.email, phone: user.phone ?? '' });
  const { m, error, errors, run } = useSubmit(
    () => api.put(`${A}/users/${user.id}`, { fullName: f.fullName.trim(), email: f.email.trim(), phone: f.phone.trim() || null }),
    () => { toast.show({ tone: 'success', title: 'Məlumatlar saxlanıldı' }); onDone(); },
  );
  return (
    <FormDialog title="Hesabı redaktə et" onClose={onClose} formId="user-edit" onSubmit={(e) => run(e, Boolean(f.fullName.trim() && f.email.trim()))} loading={m.isPending} submitLabel="Saxla" error={error}>
      <Field label="Ad və soyad" required error={errors.fullName}><Input value={f.fullName} maxLength={160} onChange={(e) => setF({ ...f, fullName: e.target.value })} autoFocus /></Field>
      <Field label="E-poçt" required error={errors.email} helper={f.email.trim().toLowerCase() !== user.email.toLowerCase() ? 'Yeni ünvana təsdiq məktubu gedəcək, açıq sessiyalar bağlanacaq' : undefined}>
        <Input type="email" value={f.email} maxLength={254} onChange={(e) => setF({ ...f, email: e.target.value })} />
      </Field>
      <Field label="Telefon" error={errors.phone}><Input type="tel" value={f.phone} maxLength={32} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
    </FormDialog>
  );
}

export function UsersPage() {
  const { can, me } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const dq = useDebounced(q, 300);
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [user, setUser] = useState<AccountRow | null>(null);
  const [step, setStep] = useState<'menu' | 'edit' | 'password' | Confirm>('menu');
  const manage = can('platform.users.manage');

  const list = useQuery({ queryKey: ['users', dq, type, status, page], queryFn: () => api.get<Page<AccountRow>>(`${A}/users`, { q: dq, type, status, page, size: 10 }), placeholderData: (p) => p });
  const close = () => { setUser(null); setStep('menu'); };
  const finish = () => { close(); void qc.invalidateQueries({ queryKey: ['users'] }); };
  const act = useMutation({
    mutationFn: ({ kind, target }: { kind: Confirm; target: AccountRow }) => CONFIRM[kind].run(target),
    onSuccess: (_, v) => { toast.show({ tone: 'success', title: CONFIRM[v.kind].done }); finish(); },
    onError: (e) => { setStep('menu'); toast.show({ tone: 'danger', title: 'Əməliyyat alınmadı', description: errorMessage(e) }); },
  });

  const columns: Column<AccountRow>[] = [
    { key: 'name', header: 'İstifadəçi', cell: (r) => <div className="min-w-0 py-1.5"><p className="truncate font-semibold text-fg">{r.fullName}</p><p className="type-caption truncate text-muted">{r.email}</p></div> },
    { key: 'type', header: 'Növ', hideOnMobile: true, cell: (r) => <div><p className="text-fg">{TYPES[r.type]}</p>{(r.companyName || r.roleName) && <p className="type-caption text-muted"><Facts items={[[Building2, r.companyName], [ShieldCheck, r.roleName]]} /></p>}</div> },
    { key: 'status', header: 'Status', className: 'whitespace-nowrap', cell: (r) => <StatusPill tone={STATUS[r.status].tone} size="sm">{r.locked && r.status === 'ACTIVE' ? 'Müvəqqəti bağlı' : STATUS[r.status].label}</StatusPill> },
    { key: 'last', header: 'Son giriş', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => <span className="text-fg-2">{r.lastLoginAt ? formatDate(r.lastLoginAt) : '—'}</span> },
    { key: 'created', header: 'Qeydiyyat', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => <span className="text-fg-2">{formatDate(r.createdAt)}</span> },
  ];

  const self = user?.id === me?.user.id;
  const action = (label: string, icon: ReactNode, onClick: () => void, danger?: boolean) => (
    <Button variant={danger ? 'danger' : 'secondary'} iconStart={icon} onClick={onClick} fullWidth>{label}</Button>
  );
  const data = list.data;
  return (
    <>
      <PageHeader title="İstifadəçilər" description="Müştərilərin, şirkət əməkdaşlarının və adminlərin hesabları." breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'İstifadəçilər' }]} />
      <Card padded={false} className="overflow-hidden">
        <div className="p-4 md:p-6">
          <Toolbar>
            <SearchInput className="w-full sm:w-80" value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Ad, e-poçt, telefon və ya şirkət" label="İstifadəçi axtarışı" />
            <Select className="w-52" aria-label="Növ" value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}>
              <option value="">Bütün növlər</option>
              {Object.entries(TYPES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
            <Select className="w-48" aria-label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">Bütün statuslar</option>
              {Object.entries(STATUS).map(([v, s]) => <option key={v} value={v}>{s.label}</option>)}
            </Select>
          </Toolbar>
          <DataTable caption="İstifadəçilər" columns={columns} rows={data?.items} rowKey={(r) => r.id} loading={list.isLoading} error={list.isError && !data} onRetry={() => void list.refetch()} filtered={Boolean(dq || type || status)} onRowClick={(r) => { setUser(r); setStep('menu'); }} />
          {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.totalElements} size={data.size} onPageChange={setPage} />}
        </div>
      </Card>

      {user && step === 'menu' && (
        <Dialog open onClose={close} title={user.fullName} description={TYPES[user.type]}>
          <p className="type-p-body text-fg-2">
            <Facts items={[[Mail, user.email], [Phone, user.phone], [Building2, user.companyName], [ShieldCheck, user.roleName], [CalendarDays, formatDate(user.createdAt)], [LogIn, user.lastLoginAt ? formatDateTime(user.lastLoginAt) : null]]} />
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <StatusPill tone={STATUS[user.status].tone} size="sm">{STATUS[user.status].label}</StatusPill>
            <StatusPill tone={user.emailVerified ? 'success' : 'warning'} size="sm">{user.emailVerified ? 'E-poçt təsdiqlənib' : 'E-poçt təsdiqlənməyib'}</StatusPill>
          </div>
          {user.companyId && <p className="type-p-body mt-3"><Link className="font-semibold text-primary hover:underline" to={`/companies/${user.companyId}`}>Şirkətə bax</Link></p>}
          {!manage ? <p className="type-p-body mt-4 text-muted">Hesabı dəyişmək icazəniz yoxdur.</p> : self ? (
            <p className="type-p-body mt-4 text-fg-2">Bu sizin hesabınızdır. Parol və məlumatlarınızı <Link className="font-semibold text-primary hover:underline" to="/profile">profil səhifəsində</Link> dəyişin.</p>
          ) : (
            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              {action('Redaktə et', <Pencil size={16} />, () => setStep('edit'))}
              {action('Yeni parol təyin et', <KeyRound size={16} />, () => setStep('password'))}
              {user.status !== 'DISABLED' && action('Bərpa linki göndər', <Send size={16} />, () => setStep('reset'))}
              {!user.emailVerified && action('E-poçtu təsdiqlə', <MailCheck size={16} />, () => setStep('verify'))}
              {action('Cihazlardan çıxar', <LogOut size={16} />, () => setStep('logout'))}
              {user.status === 'DISABLED' ? action('Blokdan çıxar', <UserCheck size={16} />, () => setStep('unblock')) : action('Blokla', <Ban size={16} />, () => setStep('block'), true)}
              {action('Hesabı sil', <Trash2 size={16} />, () => setStep('delete'), true)}
            </div>
          )}
        </Dialog>
      )}
      {user && step === 'edit' && <EditDialog user={user} onClose={() => setStep('menu')} onDone={finish} />}
      {user && step === 'password' && <PasswordDialog user={user} onClose={() => setStep('menu')} onDone={finish} />}
      {user && step !== 'menu' && step !== 'edit' && step !== 'password' && (
        <ConfirmDialog open onClose={() => setStep('menu')} onConfirm={() => act.mutate({ kind: step, target: user })} loading={act.isPending}
          destructive={CONFIRM[step].destructive} title={CONFIRM[step].title} description={CONFIRM[step].text(user)} confirmLabel={CONFIRM[step].button} />
      )}
    </>
  );
}
