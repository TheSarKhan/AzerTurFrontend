import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, Checkbox, PageHeader, ConfirmDialog, Drawer, Field, FormStack, Input, Skeleton, Textarea, useToast } from '@aztrip/ui';
import type { PermissionView, RoleView } from '@aztrip/api';
import { errorMessage } from '@aztrip/api';
import { Lock, Plus, ShieldCheck, Trash2, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { StatusPill } from '../../components/StatusPill';
import { useAuth } from '../../auth/AuthProvider';
import { api, A } from '../../lib/api';
import { fieldErrors } from '../../lib/form';
import { adminModuleLabel as moduleLabel, adminModules as permissionModules } from '../../lib/labels';

const order = (m: string) => { const i = permissionModules.findIndex(([k]) => k === m); return i === -1 ? 99 : i; };

function RoleDrawer({ role, permissions, onClose }: { role: RoleView | 'new'; permissions: PermissionView[]; onClose: () => void }) {
  const { can } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();
  const existing = role === 'new' ? null : role;
  const readOnly = existing?.system ?? false;
  const [name, setName] = useState(existing?.name ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [selected, setSelected] = useState(new Set(existing?.permissions ?? []));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const groups = useMemo(() => {
    const map = new Map<string, PermissionView[]>();
    for (const p of permissions) map.set(p.module, [...(map.get(p.module) ?? []), p]);
    return [...map.entries()].sort((a, b) => order(a[0]) - order(b[0]));
  }, [permissions]);

  const toggle = (code: string, on: boolean) => setSelected((s) => { const n = new Set(s); if (on) n.add(code); else n.delete(code); return n; });
  const toggleGroup = (items: PermissionView[], on: boolean) => setSelected((s) => { const n = new Set(s); for (const p of items) if (can(p.code)) { if (on) n.add(p.code); else n.delete(p.code); } return n; });

  const save = useMutation({
    mutationFn: () => {
      const body = { name: name.trim(), description: description.trim() || null, permissions: [...selected] };
      return existing ? api.put<RoleView>(`${A}/roles/${existing.id}`, body) : api.post<RoleView>(`${A}/roles`, body);
    },
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['admins'] }); toast.show({ tone: 'success', title: existing ? 'Rol yeniləndi' : 'Rol yaradıldı' }); onClose(); },
    onError: (e) => { setErrors(fieldErrors(e)); setError(errorMessage(e)); },
  });
  const remove = useMutation({
    mutationFn: () => api.delete(`${A}/roles/${existing!.id}`),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['admins'] }); toast.show({ tone: 'success', title: 'Rol silindi' }); onClose(); },
    onError: (e) => { setConfirmDelete(false); setError(errorMessage(e)); },
  });

  const submit = () => {
    setError(null);
    if (!name.trim()) return setErrors({ name: 'Ad tələb olunur' });
    setErrors({});
    save.mutate();
  };

  return (
    <Drawer open onClose={onClose} title={existing ? (readOnly ? existing.name : 'Rolu redaktə et') : 'Yeni rol'} width={640}
      footer={readOnly ? undefined : (
        <>
          {existing && can('platform.roles.manage') && <Button variant="tertiary" className="mr-auto text-danger" iconStart={<Trash2 size={16} />} onClick={() => setConfirmDelete(true)}>Rolu sil</Button>}
          <Button variant="secondary" onClick={onClose}>Ləğv et</Button>
          <Button loading={save.isPending} onClick={submit}>Saxla</Button>
        </>
      )}>
      <FormStack>
        {readOnly && <Alert tone="info" title="Sistem rolu">Super admin rolunun icazələri dəyişdirilə bilməz. Bütün bölmələrə tam giriş verir.</Alert>}
        {error && <Alert tone="danger">{error}</Alert>}
        <Field label="Rolun adı" error={errors.name} required><Input value={name} maxLength={80} readOnly={readOnly} onChange={(e) => setName(e.target.value)} autoFocus={!existing} /></Field>
        <Field label="Təsvir"><Textarea rows={2} maxLength={250} value={description} readOnly={readOnly} onChange={(e) => setDescription(e.target.value)} /></Field>
        <div>
          <div className="mb-2 flex items-baseline justify-between"><h3 className="type-p-card text-fg">İcazələr</h3><span className="type-caption text-muted">{selected.size} seçilib</span></div>
          {!readOnly && <p className="type-p-body mb-3 text-fg-2">Özünüzdə olmayan icazəni başqasına vermək olmaz, belə bəndlər bağlıdır.</p>}
          <div className="flex flex-col gap-4">
            {groups.map(([module, items]) => {
              const grantable = items.filter((p) => can(p.code));
              const all = grantable.length > 0 && grantable.every((p) => selected.has(p.code));
              return (
                <fieldset key={module} className="rounded-card border border-line p-4">
                  <legend className="px-1 text-sm font-semibold text-fg">{moduleLabel(module)}</legend>
                  {!readOnly && grantable.length > 1 && <div className="mb-2"><Checkbox label="Hamısını seç" checked={all} onChange={(e) => toggleGroup(items, e.target.checked)} /></div>}
                  <ul className="flex flex-col gap-2">
                    {items.map((p) => (
                      <li key={p.code}><Checkbox label={p.description} checked={selected.has(p.code) || readOnly} disabled={readOnly || !can(p.code)} onChange={(e) => toggle(p.code, e.target.checked)} /></li>
                    ))}
                  </ul>
                </fieldset>
              );
            })}
          </div>
        </div>
      </FormStack>
      <ConfirmDialog open={confirmDelete} onClose={() => setConfirmDelete(false)} onConfirm={() => remove.mutate()} loading={remove.isPending} destructive title="Rol silinsin?" description="Rol istifadə olunursa silinmir. Əvvəlcə adminlərin rolunu dəyişin." confirmLabel="Sil" cancelLabel="Geri" />
    </Drawer>
  );
}

export function RolesPage() {
  const { can } = useAuth();
  const [open, setOpen] = useState<RoleView | 'new' | null>(null);
  const roles = useQuery({ queryKey: ['admins', 'roles'], queryFn: () => api.get<RoleView[]>(`${A}/roles`) });
  const perms = useQuery({ queryKey: ['admins', 'permissions'], queryFn: () => api.get<PermissionView[]>(`${A}/permissions`), enabled: can('platform.admins.view') });

  return (
    <>
      <PageHeader title="Rollar" description="Rol adminin nələri görə və edə biləcəyini müəyyən edir." breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Adminlər', to: '/admins' }, { label: 'Rollar' }]}
        actions={can('platform.roles.manage') ? <Button iconStart={<Plus size={18} />} onClick={() => setOpen('new')}>Yeni rol</Button> : undefined} />
      {roles.isLoading ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"><Skeleton className="h-36" /><Skeleton className="h-36" /><Skeleton className="h-36" /></div> : roles.isError ? <Alert tone="danger" title="Rollar yüklənmədi">{errorMessage(roles.error)}</Alert> : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {roles.data?.map((r) => (
            <li key={r.id}>
              <Card className="h-full">
                <button type="button" onClick={() => setOpen(r)} disabled={!perms.data} className="flex h-full w-full flex-col text-left">
                  <div className="mb-3 flex items-start gap-3">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-control bg-[#FFEDD5] text-[#C2410C]" aria-hidden="true">{r.system ? <Lock size={20} /> : <ShieldCheck size={20} />}</span>
                    <div className="min-w-0 flex-1"><h3 className="type-p-card text-fg">{r.name}</h3>{r.system && <StatusPill size="sm">Sistem rolu</StatusPill>}</div>
                  </div>
                  <p className="type-p-body mb-4 line-clamp-2 text-fg-2">{r.description || (r.system ? 'Bütün bölmələrə tam giriş.' : 'Təsvir yoxdur.')}</p>
                  <div className="mt-auto flex items-center gap-4 border-t border-line pt-3 text-sm text-fg-2">
                    <span className="inline-flex items-center gap-1.5"><Users size={15} aria-hidden="true" />{r.members} admin</span>
                    <span>{r.system ? 'Bütün icazələr' : `${r.permissions.length} icazə`}</span>
                  </div>
                </button>
              </Card>
            </li>
          ))}
        </ul>
      )}
      {open && perms.data && <RoleDrawer key={open === 'new' ? 'new' : open.id} role={open} permissions={perms.data} onClose={() => setOpen(null)} />}
    </>
  );
}
