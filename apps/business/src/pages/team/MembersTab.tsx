import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, ConfirmDialog, DataTable, Dialog, Field, FormStack, IconButton, Input, Menu, Pagination, SearchInput, Select, Toolbar, formatDate, useDebounced, useToast, type Column, type MenuItem } from '@aztrip/ui';
import type { Member, Page, RoleView } from '@aztrip/api';
import { errorMessage } from '@aztrip/api';
import { MoreHorizontal, Pencil, Plus, UserCheck, UserX } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { StatusPill } from '../../components/StatusPill';
import { useAuth } from '../../auth/AuthProvider';
import { api, B } from '../../lib/api';
import { fieldErrors } from '../../lib/form';
import { memberStatus } from '../../lib/labels';
import { Avatar } from '../customers/CustomersPage';
import { EmailField } from '../../components/EmailField';
import { EMAIL_HINT, emailIssue } from '../../lib/email';

function useRoles() {
  return useQuery({ queryKey: ['team', 'roles'], queryFn: () => api.get<RoleView[]>(`${B}/roles`) });
}

function InviteDialog({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const roles = useRoles();
  const assignable = roles.data?.filter((r) => !r.system) ?? [];
  const [f, setF] = useState({ fullName: '', email: '', roleId: '', jobTitle: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const invite = useMutation({
    mutationFn: () => api.post<Member>(`${B}/employees`, { fullName: f.fullName.trim(), email: f.email.trim(), roleId: f.roleId, jobTitle: f.jobTitle.trim() || null }),
    onSuccess: (m) => { void qc.invalidateQueries({ queryKey: ['team'] }); toast.show({ tone: 'success', title: 'Dəvət göndərildi', description: `${m.email} ünvanına giriş üçün keçid göndərildi.` }); onClose(); },
    onError: (e) => { setErrors(fieldErrors(e)); setError(errorMessage(e)); },
  });
  function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const local: Record<string, string> = {};
    if (!f.fullName.trim()) local.fullName = 'Ad tələb olunur';
    if (!f.email.trim()) local.email = 'E-poçt tələb olunur';
    else if (emailIssue(f.email)) local.email = EMAIL_HINT;
    if (!f.roleId) local.roleId = 'Rol seçin';
    setErrors(local);
    if (Object.keys(local).length === 0) invite.mutate();
  }
  return (
    <Dialog open onClose={onClose} title="Əməkdaş dəvət et" description="Əməkdaşa giriş keçidi göndərilir. Parolu özü təyin edir."
      footer={<><Button variant="secondary" onClick={onClose}>Ləğv et</Button><Button type="submit" form="invite-form" loading={invite.isPending}>Dəvət göndər</Button></>}>
      <form id="invite-form" onSubmit={submit} noValidate>
        <FormStack>
          {error && !Object.keys(errors).length && <Alert tone="danger">{error}</Alert>}
          <Field label="Ad və soyad" error={errors.fullName} required><Input value={f.fullName} maxLength={160} onChange={(e) => setF({ ...f, fullName: e.target.value })} autoFocus /></Field>
          <EmailField value={f.email} onChange={(v) => setF({ ...f, email: v })} error={errors.email} required />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Rol" error={errors.roleId} required helper={roles.isSuccess && assignable.length === 0 ? 'Əvvəlcə "Rollar" bölməsində rol yaradın' : undefined}>
              <Select value={f.roleId} onChange={(e) => setF({ ...f, roleId: e.target.value })}><option value="">Seçin</option>{assignable.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select>
            </Field>
            <Field label="Vəzifə"><Input value={f.jobTitle} maxLength={100} onChange={(e) => setF({ ...f, jobTitle: e.target.value })} placeholder="Məsələn, satış meneceri" /></Field>
          </div>
        </FormStack>
      </form>
    </Dialog>
  );
}

function EditDialog({ member, onClose }: { member: Member; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const roles = useRoles();
  const [f, setF] = useState({ roleId: member.roleId, jobTitle: member.jobTitle ?? '' });
  const [error, setError] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: () => api.patch<Member>(`${B}/employees/${member.id}`, { roleId: f.roleId, jobTitle: f.jobTitle.trim() || null }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['team'] }); toast.show({ tone: 'success', title: 'Dəyişikliklər saxlanıldı' }); onClose(); },
    onError: (e) => setError(errorMessage(e)),
  });
  const assignable = roles.data?.filter((r) => !r.system || r.id === member.roleId) ?? [];
  return (
    <Dialog open onClose={onClose} title="Rolu və vəzifəni dəyiş" description={`${member.fullName}, ${member.email}`}
      footer={<><Button variant="secondary" onClick={onClose}>Ləğv et</Button><Button loading={save.isPending} onClick={() => save.mutate()}>Saxla</Button></>}>
      <FormStack>
        {error && <Alert tone="danger">{error}</Alert>}
        <Field label="Rol" helper="Rol dəyişəndə əməkdaşın icazələri dərhal yenilənir"><Select value={f.roleId} onChange={(e) => setF({ ...f, roleId: e.target.value })}>{assignable.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select></Field>
        <Field label="Vəzifə"><Input value={f.jobTitle} maxLength={100} onChange={(e) => setF({ ...f, jobTitle: e.target.value })} /></Field>
      </FormStack>
    </Dialog>
  );
}

export function MembersTab() {
  const { me, can } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [inviting, setInviting] = useState(false);
  const [editing, setEditing] = useState<Member | null>(null);
  const [toggle, setToggle] = useState<Member | null>(null);
  const dq = useDebounced(q, 300);
  const list = useQuery({ queryKey: ['team', 'members', dq, status, page], queryFn: () => api.get<Page<Member>>(`${B}/employees`, { q: dq, status, page, size: 10 }), placeholderData: (p) => p });

  const setActive = useMutation({
    mutationFn: ({ m, next }: { m: Member; next: 'ACTIVE' | 'DISABLED' }) => api.patch<Member>(`${B}/employees/${m.id}`, { status: next }),
    onSuccess: (m) => { void qc.invalidateQueries({ queryKey: ['team'] }); toast.show({ tone: 'success', title: m.status === 'ACTIVE' ? 'Əməkdaş aktiv edildi' : 'Əməkdaş deaktiv edildi' }); setToggle(null); },
    onError: (e) => { setToggle(null); toast.show({ tone: 'danger', title: errorMessage(e) }); },
  });

  const canUpdate = can('employees.update');
  const rowMenu = (m: Member): MenuItem[] => {
    const owner = m.roleCode === 'OWNER';
    const self = m.userId === me?.user.id;
    const items: MenuItem[] = [{ label: 'Rolu və vəzifəni dəyiş', icon: <Pencil size={16} />, disabled: owner, reason: 'Rəhbərin rolu dəyişdirilə bilməz', onSelect: () => setEditing(m) }];
    if (m.status === 'ACTIVE') items.push({ label: 'Deaktiv et', icon: <UserX size={16} />, destructive: true, separatorBefore: true, disabled: owner || self, reason: owner ? 'Rəhbər deaktiv edilə bilməz' : 'Özünüzü deaktiv edə bilməzsiniz', onSelect: () => setToggle(m) });
    if (m.status === 'DISABLED') items.push({ label: 'Yenidən aktiv et', icon: <UserCheck size={16} />, separatorBefore: true, onSelect: () => setActive.mutate({ m, next: 'ACTIVE' }) });
    return items;
  };

  const columns: Column<Member>[] = [
    {
      key: 'name', header: 'Əməkdaş',
      cell: (m) => (
        <div className="flex min-w-0 items-center gap-3 py-1.5">
          <Avatar name={m.fullName} />
          <div className="min-w-0"><p className="truncate font-semibold text-fg">{m.fullName}{m.userId === me?.user.id && <span className="type-caption ml-2 font-normal text-muted">siz</span>}</p><p className="type-caption truncate text-muted">{m.email}</p></div>
        </div>
      ),
    },
    { key: 'role', header: 'Rol', className: 'whitespace-nowrap', cell: (m) => <span className="font-medium text-fg">{m.roleName}</span> },
    { key: 'job', header: 'Vəzifə', hideOnMobile: true, cell: (m) => (m.jobTitle ? <span className="text-fg-2">{m.jobTitle}</span> : <span className="text-muted">Göstərilməyib</span>) },
    { key: 'status', header: 'Status', className: 'whitespace-nowrap', cell: (m) => <StatusPill size="sm" tone={memberStatus[m.status]?.tone}>{memberStatus[m.status]?.label ?? m.status}</StatusPill> },
    { key: 'login', header: 'Son giriş', hideOnMobile: true, className: 'whitespace-nowrap', cell: (m) => (m.lastLoginAt ? <span className="text-fg-2">{formatDate(m.lastLoginAt)}</span> : <span className="text-muted">Hələ girməyib</span>) },
    ...(canUpdate ? [{ key: 'menu', header: <span className="sr-only">Əməliyyatlar</span>, align: 'right' as const, width: '56px', cell: (m: Member) => <Menu label={`${m.fullName}: əməliyyatlar`} items={rowMenu(m)} trigger={<IconButton label="Əməliyyatlar"><MoreHorizontal size={20} /></IconButton>} /> }] : []),
  ];

  const data = list.data;
  return (
    <>
      <Toolbar>
        <SearchInput className="w-full sm:w-72" value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Ad və ya e-poçt" label="Əməkdaş axtarışı" />
        <Select className="w-44" aria-label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">Bütün statuslar</option>{Object.entries(memberStatus).map(([v, l]) => <option key={v} value={v}>{l.label}</option>)}</Select>
        {can('employees.invite') && <Button className="ml-auto" iconStart={<Plus size={18} />} onClick={() => setInviting(true)}>Əməkdaş dəvət et</Button>}
      </Toolbar>
      <DataTable caption="Əməkdaşlar" columns={columns} rows={data?.items} rowKey={(m) => m.id} loading={list.isLoading} error={list.isError && !data} onRetry={() => void list.refetch()} filtered={Boolean(dq || status)} />
      {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.totalElements} size={data.size} onPageChange={setPage} />}
      {inviting && <InviteDialog onClose={() => setInviting(false)} />}
      {editing && <EditDialog member={editing} onClose={() => setEditing(null)} />}
      <ConfirmDialog open={toggle !== null} onClose={() => setToggle(null)} onConfirm={() => toggle && setActive.mutate({ m: toggle, next: 'DISABLED' })} loading={setActive.isPending} destructive title="Əməkdaş deaktiv edilsin?" description={toggle ? `${toggle.fullName} panelə daxil ola bilməyəcək. İstədiyiniz vaxt yenidən aktiv edə bilərsiniz.` : undefined} confirmLabel="Deaktiv et" cancelLabel="Geri" />
    </>
  );
}
