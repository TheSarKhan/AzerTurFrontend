import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, ConfirmDialog, DataTable, EmptyState, Field, Input, PageHeader, Pagination, SearchInput, Select, Toolbar, formatDateTime, useDebounced, useToast, type Column } from '@aztrip/ui';
import type { Member, Page, RoleView } from '@aztrip/api';
import { errorMessage } from '@aztrip/api';
import { Pencil, Plus, UserCheck, UserX } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { FormDialog, useSubmit } from '../../components/FormDialog';
import { StatusPill } from '../../components/StatusPill';
import { api, A } from '../../lib/api';
import { memberStatusLabels } from '../../lib/labels';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function useRoles() {
  return useQuery({ queryKey: ['admins', 'roles'], queryFn: () => api.get<RoleView[]>(`${A}/roles`) });
}

function InviteDialog({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const roles = useRoles();
  const assignable = roles.data?.filter((r) => !r.system) ?? [];
  const [f, setF] = useState({ fullName: '', email: '', roleId: '', jobTitle: '' });
  const { m, error, errors, run } = useSubmit(() => api.post<Member>(`${A}/admins`, { fullName: f.fullName.trim(), email: f.email.trim(), roleId: f.roleId, jobTitle: f.jobTitle.trim() || null }), () => { onDone(); onClose(); });
  const valid = Boolean(f.fullName.trim()) && EMAIL.test(f.email.trim()) && Boolean(f.roleId);
  return (
    <FormDialog title="Admin dəvət et" description="Dəvət olunan şəxs e-poçt vasitəsilə parolunu təyin edir." onClose={onClose} formId="admin-invite" onSubmit={(e) => run(e, valid)} loading={m.isPending} submitLabel="Dəvət göndər" error={error}>
      <Field label="Ad və soyad" required error={errors.fullName}><Input value={f.fullName} maxLength={160} onChange={(e) => setF({ ...f, fullName: e.target.value })} autoFocus /></Field>
      <Field label="E-poçt" required error={errors.email ?? (f.email && !EMAIL.test(f.email.trim()) ? 'E-poçt ünvanı düzgün deyil' : undefined)}><Input type="email" value={f.email} maxLength={160} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Rol" required error={errors.roleId} helper={roles.isSuccess && assignable.length === 0 ? 'Əvvəlcə “Rollar” bölməsində rol yaradın' : 'Yalnız özünüzdə olan icazələri verə bilərsiniz'}>
          <Select value={f.roleId} onChange={(e) => setF({ ...f, roleId: e.target.value })}><option value="">Seçin</option>{assignable.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select>
        </Field>
        <Field label="Vəzifə"><Input value={f.jobTitle} maxLength={100} onChange={(e) => setF({ ...f, jobTitle: e.target.value })} /></Field>
      </div>
    </FormDialog>
  );
}

function EditDialog({ member, onClose, onDone }: { member: Member; onClose: () => void; onDone: () => void }) {
  const roles = useRoles();
  const [f, setF] = useState({ roleId: member.roleId, jobTitle: member.jobTitle ?? '' });
  const { m, error, run } = useSubmit(() => api.patch<Member>(`${A}/admins/${member.userId}`, { roleId: f.roleId, jobTitle: f.jobTitle.trim() || null }), () => { onDone(); onClose(); });
  const assignable = roles.data?.filter((r) => !r.system || r.id === member.roleId) ?? [];
  return (
    <FormDialog title={member.fullName} description={member.email} onClose={onClose} formId="admin-edit" onSubmit={(e) => run(e, Boolean(f.roleId))} loading={m.isPending} submitLabel="Saxla" error={error}>
      <Field label="Rol"><Select value={f.roleId} disabled={member.roleCode === 'SUPER_ADMIN' || assignable.every((r) => r.id === member.roleId)} onChange={(e) => setF({ ...f, roleId: e.target.value })}>{assignable.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select></Field>
      <Field label="Vəzifə"><Input value={f.jobTitle} maxLength={100} onChange={(e) => setF({ ...f, jobTitle: e.target.value })} /></Field>
    </FormDialog>
  );
}

export function AdminsPage() {
  const { can, me } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const dq = useDebounced(q, 300);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [inviting, setInviting] = useState(false);
  const [editing, setEditing] = useState<Member | null>(null);
  const [toggling, setToggling] = useState<Member | null>(null);
  const manage = can('platform.admins.manage');
  const list = useQuery({ queryKey: ['admins', 'members', dq, status, page], queryFn: () => api.get<Page<Member>>(`${A}/admins`, { q: dq, status, page, size: 10 }), placeholderData: (p) => p });
  const refresh = () => qc.invalidateQueries({ queryKey: ['admins'] });
  const toggle = useMutation({
    mutationFn: (m: Member) => api.patch<Member>(`${A}/admins/${m.userId}`, { status: m.status === 'DISABLED' ? 'ACTIVE' : 'DISABLED' }),
    onSuccess: (m) => { setToggling(null); void refresh(); toast.show({ tone: 'success', title: m.status === 'DISABLED' ? 'Admin deaktiv edildi' : 'Admin aktiv edildi' }); },
    onError: (e) => { setToggling(null); toast.show({ tone: 'danger', title: 'Əməliyyat alınmadı', description: errorMessage(e) }); },
  });

  const columns: Column<Member>[] = [
    { key: 'who', header: 'Admin', cell: (m) => <div className="min-w-0 py-1.5"><p className="truncate font-semibold text-fg">{m.fullName}</p><p className="type-caption truncate text-muted">{m.email}</p></div> },
    { key: 'role', header: 'Rol', hideOnMobile: true, className: 'whitespace-nowrap', cell: (m) => <div><p className="text-fg-2">{m.roleName}</p>{m.jobTitle && <p className="type-caption text-muted">{m.jobTitle}</p>}</div> },
    { key: 'last', header: 'Son giriş', hideOnMobile: true, className: 'whitespace-nowrap', cell: (m) => <span className="text-fg-2">{m.lastLoginAt ? formatDateTime(m.lastLoginAt) : 'Hələ girməyib'}</span> },
    { key: 'st', header: 'Status', className: 'whitespace-nowrap', cell: (m) => { const s = memberStatusLabels[m.status]; return <StatusPill tone={s?.tone ?? 'neutral'} size="sm">{s?.label ?? m.status}</StatusPill>; } },
    ...(manage ? [{ key: 'act', header: '', align: 'right' as const, className: 'whitespace-nowrap', cell: (m: Member) => (
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="secondary" iconStart={<Pencil size={14} />} onClick={() => setEditing(m)}>Redaktə</Button>
        {m.userId !== me?.user.id && m.roleCode !== 'SUPER_ADMIN' && (
          <Button size="sm" variant={m.status === 'DISABLED' ? 'secondary' : 'danger'} iconStart={m.status === 'DISABLED' ? <UserCheck size={14} /> : <UserX size={14} />} onClick={() => setToggling(m)}>{m.status === 'DISABLED' ? 'Aktiv et' : 'Deaktiv et'}</Button>
        )}
      </div>
    ) }] : []),
  ];
  const data = list.data;
  return (
    <>
      <PageHeader title="Adminlər" description="Platformanı idarə edən əməkdaşlar." breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Adminlər' }]}
        actions={manage ? <Button iconStart={<Plus size={18} />} onClick={() => setInviting(true)}>Admin dəvət et</Button> : undefined} />
      <Card padded={false} className="overflow-hidden">
        <div className="p-4 md:p-6">
          <Toolbar>
            <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Ad və ya e-poçt" aria-label="Axtarış" />
            <Select className="w-48" aria-label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">Bütün statuslar</option>{Object.entries(memberStatusLabels).map(([v, l]) => <option key={v} value={v}>{l.label}</option>)}</Select>
          </Toolbar>
          {data && data.totalElements === 0 && !dq && !status ? <EmptyState compact kind="empty" title="Admin yoxdur" /> : (
            <DataTable caption="Adminlər" columns={columns} rows={data?.items} rowKey={(m) => m.id} loading={list.isLoading} error={list.isError && !data} onRetry={() => void list.refetch()} filtered={Boolean(dq || status)} />
          )}
          {data && data.totalElements > 0 && <Pagination page={data.page} totalPages={data.totalPages} total={data.totalElements} size={data.size} onPageChange={setPage} />}
        </div>
      </Card>
      {inviting && <InviteDialog onClose={() => setInviting(false)} onDone={() => { void refresh(); toast.show({ tone: 'success', title: 'Dəvət göndərildi' }); }} />}
      {editing && <EditDialog member={editing} onClose={() => setEditing(null)} onDone={() => { void refresh(); toast.show({ tone: 'success', title: 'Dəyişikliklər saxlanıldı' }); }} />}
      {toggling && <ConfirmDialog open onClose={() => setToggling(null)} onConfirm={() => toggle.mutate(toggling)} loading={toggle.isPending} destructive={toggling.status !== 'DISABLED'} title={toggling.status === 'DISABLED' ? 'Admin aktiv edilsin?' : 'Admin deaktiv edilsin?'} description={toggling.status === 'DISABLED' ? `${toggling.fullName} yenidən giriş edə biləcək.` : `${toggling.fullName} bütün cihazlardan çıxarılır və giriş edə bilməyəcək.`} confirmLabel={toggling.status === 'DISABLED' ? 'Aktiv et' : 'Deaktiv et'} />}
    </>
  );
}
