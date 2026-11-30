import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, Field, Input, ProgressRing, Select, Skeleton, StatusText, Tabs, Textarea, categorical, statusColors, useToast } from '@aztrip/ui';
import type { BankAccount, CompanyDocument, CompanyForm, CompanyView, UploadedFile } from '@aztrip/api';
import { errorMessage, isApiError } from '@aztrip/api';
import { Check, Circle, Send, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useBlocker, useSearchParams, type BlockerFunction } from 'react-router';
import { ConfirmDialog } from '@aztrip/ui';
import { useAuth } from '../../auth/AuthProvider';
import { api, B } from '../../lib/api';
import { activityTypes, companyStatusExplain, companyStatusLabels, companyStatusTone } from '../../lib/labels';
import { fileUrl, useCities } from '../../lib/reference';
import { BankTab, DocumentsTab, HistoryTab, ServicesTab } from './Tabs';

const TABS = [
  { value: 'profile', label: 'Profil' },
  { value: 'contact', label: 'Əlaqə və nümayəndə' },
  { value: 'documents', label: 'Sənədlər' },
  { value: 'bank', label: 'Bank hesabları' },
  { value: 'services', label: 'Xidmətlər və tənzimləmələr' },
  { value: 'history', label: 'Tarixçə' },
];

const formOf = (c: CompanyView): CompanyForm => ({
  legalName: c.legalName, brandName: c.brandName, voen: c.voen, activityType: c.activityType, description: c.description, address: c.address, cityId: c.cityId, email: c.email, phone: c.phone,
  website: c.website, instagram: c.instagram, facebook: c.facebook, whatsapp: c.whatsapp, representativeName: c.representativeName, representativePhone: c.representativePhone,
  representativePosition: c.representativePosition, logoFileId: c.logoFileId, coverFileId: c.coverFileId,
});
const txt = (v: string): string | null => (v.trim() === '' ? null : v);

function Page({ initial }: { initial: CompanyView }) {
  const { can, reload } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();
  const cities = useCities(null);
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.value === params.get('tab')) ? params.get('tab')! : 'profile';
  const [company, setCompany] = useState(initial);
  const [form, setForm] = useState<CompanyForm>(formOf(initial));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const saved = useRef(JSON.stringify(formOf(initial)));
  const canEdit = can('settings.update') && company.status !== 'DEACTIVATED';
  const dirty = JSON.stringify(form) !== saved.current;
  const locked = company.status === 'APPROVED' || company.status === 'SUSPENDED';

  const docs = useQuery({ queryKey: ['company', 'documents'], queryFn: () => api.get<CompanyDocument[]>(`${B}/company/documents`) });
  const banks = useQuery({ queryKey: ['company', 'banks'], queryFn: () => api.get<BankAccount[]>(`${B}/company/bank-accounts`) });

  const refreshCompany = useCallback(async () => {
    const c = await api.get<CompanyView>(`${B}/company`);
    setCompany(c);
    void qc.invalidateQueries({ queryKey: ['company'] });
    await reload();
  }, [qc, reload]);
  const refreshLists = () => { void docs.refetch(); void banks.refetch(); void refreshCompany(); };

  const save = useMutation({
    mutationFn: () => api.put<CompanyView>(`${B}/company`, { ...form, brandName: form.brandName.trim() }),
    onSuccess: (c) => { setCompany(c); saved.current = JSON.stringify(formOf(c)); setForm(formOf(c)); setErrors({}); void reload(); toast.show({ tone: 'success', title: 'Dəyişikliklər saxlanıldı' }); },
    onError: (e) => {
      if (isApiError(e) && Object.keys(e.fields).length) setErrors(e.fields);
      toast.show({ tone: 'danger', title: 'Saxlamaq alınmadı', description: errorMessage(e) });
    },
  });
  const submit = useMutation({
    mutationFn: async () => {
      if (dirty) await api.put<CompanyView>(`${B}/company`, { ...form, brandName: form.brandName.trim() });
      return api.post<CompanyView>(`${B}/company/submit`);
    },
    onSuccess: (c) => { setCompany(c); saved.current = JSON.stringify(formOf(c)); setForm(formOf(c)); void reload(); void qc.invalidateQueries({ queryKey: ['company'] }); toast.show({ tone: 'success', title: 'Qeydiyyat yoxlamaya göndərildi' }); },
    onError: (e) => toast.show({ tone: 'danger', title: isApiError(e) && e.code === 'COMPANY_INCOMPLETE' ? 'Qeydiyyat məlumatları tam deyil' : errorMessage(e), description: isApiError(e) && e.code === 'COMPANY_INCOMPLETE' ? Object.values(e.fields).join('. ') : undefined }),
  });
  const resend = useMutation({
    mutationFn: () => api.post(`${B}/auth/resend-verification`),
    onSuccess: () => toast.show({ tone: 'success', title: 'Təsdiq məktubu göndərildi' }),
    onError: (e) => toast.show({ tone: 'danger', title: errorMessage(e) }),
  });

  const set = <K extends keyof CompanyForm>(k: K, v: CompanyForm[K]) => setForm((f) => ({ ...f, [k]: v }));

  // readiness is judged on what the server holds, because that is what review sees
  const checks = useMemo(() => [
    { label: 'E-poçt ünvanı təsdiqlənib', ok: company.emailVerified, tab: 'profile', action: !company.emailVerified },
    { label: 'Rəsmi ad və VÖEN', ok: Boolean(company.legalName && company.voen), tab: 'profile' },
    { label: 'Ünvan, telefon və e-poçt', ok: Boolean(company.address && company.phone && company.email), tab: 'contact' },
    { label: 'Nümayəndə', ok: Boolean(company.representativeName), tab: 'contact' },
    { label: 'Şirkət təsviri', ok: Boolean(company.description), tab: 'profile' },
    { label: 'Ən azı 1 sənəd', ok: (docs.data?.length ?? 0) > 0, tab: 'documents' },
    { label: 'Bank hesabı', ok: (banks.data?.length ?? 0) > 0, tab: 'bank' },
    { label: 'Xidmət kateqoriyası', ok: company.categoryIds.length > 0, tab: 'services' },
  ], [company, docs.data, banks.data]);
  const done = checks.filter((c) => c.ok).length;
  const ready = done === checks.length;
  const canSubmit = (company.status === 'DRAFT' || company.status === 'REVISION_REQUIRED') && canEdit;

  const shouldBlock = useCallback<BlockerFunction>(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname, [dirty]);
  const blocker = useBlocker(shouldBlock);
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  async function upload(file: File, purpose: 'LOGO' | 'COVER') {
    try {
      const f = new FormData();
      f.append('file', file);
      f.append('purpose', purpose);
      const up = await api.upload<UploadedFile>(`${B}/files`, f);
      set(purpose === 'LOGO' ? 'logoFileId' : 'coverFileId', up.id);
    } catch (e) {
      toast.show({ tone: 'danger', title: errorMessage(e) });
    }
  }

  const tone = companyStatusTone[company.status] ?? 'neutral';
  const formTab = tab === 'profile' || tab === 'contact';

  return (
    <div className="mx-auto grid w-full max-w-[1280px] items-start gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
      <aside className="flex flex-col gap-4 lg:sticky lg:top-24">
        <Card className="flex flex-col">
          <h1 className="type-p-section text-fg">Şirkət</h1>
          <p className="mb-3 mt-0.5"><StatusText tone={tone}>{companyStatusLabels[company.status] ?? company.status}</StatusText></p>
          <p className="type-p-body text-fg-2">{companyStatusExplain[company.status]}</p>
          {company.statusReason && <p className="type-p-body mt-3 rounded-item bg-page-alt p-3 text-fg">{company.statusReason}</p>}

          {(company.status === 'DRAFT' || company.status === 'REVISION_REQUIRED') && (
            <>
              <div className="my-5 flex items-center gap-3 border-t border-line pt-5">
                <ProgressRing value={(done / checks.length) * 100} size={56} label="Hazırlıq" color={ready ? statusColors.success : categorical[0]} />
                <div><h2 className="type-p-card text-fg">Hazırlıq</h2><p className="type-caption text-muted">{done} / {checks.length} bənd tamamdır</p></div>
              </div>
              <ul className="flex flex-col gap-2.5 overflow-y-auto">
                {checks.map((c) => (
                  <li key={c.label} className="flex items-start gap-2.5 text-sm">
                    {c.ok ? <Check size={16} className="mt-0.5 shrink-0 text-success" aria-label="Tamamdır" /> : <Circle size={16} className="mt-0.5 shrink-0 text-line-input" aria-label="Çatışmır" />}
                    <button type="button" onClick={() => setParams({ tab: c.tab }, { replace: true })} className={`text-left ${c.ok ? 'text-fg-2' : 'font-medium text-fg hover:underline'}`}>{c.label}</button>
                    {c.action && <Button size="sm" variant="tertiary" loading={resend.isPending} onClick={() => resend.mutate()} className="-my-1.5 ml-auto h-8 px-2">Göndər</Button>}
                  </li>
                ))}
              </ul>
              <div className="pt-5">
                <Button fullWidth size="lg" iconStart={<Send size={18} />} loading={submit.isPending} disabled={!ready || !canSubmit} title={!ready ? 'Hazırlıq siyahısını tamamlayın' : undefined} onClick={() => submit.mutate()}>Yoxlamaya göndər</Button>
                {dirty && ready && <p className="type-caption mt-2 text-muted">Saxlanılmamış dəyişikliklər göndərmədən əvvəl saxlanılacaq.</p>}
              </div>
            </>
          )}
        </Card>
      </aside>

      <Card padded={false} className="flex flex-col lg:max-h-[calc(100dvh-8rem)]">
        <div className="px-4 pt-2 md:px-6">
          <Tabs label="Şirkət bölmələri" value={tab} onChange={(v) => setParams({ tab: v }, { replace: true })} items={TABS} />
        </div>
        <fieldset disabled={!canEdit && formTab} className="m-0 min-h-0 flex-1 overflow-y-auto border-0 p-4 md:p-6">
          {tab === 'profile' && (
            <div className="grid gap-x-5 gap-y-4 md:grid-cols-6">
              <Field className="md:col-span-3" label="Rəsmi ad" error={errors.legalName} required helper={locked ? 'Təsdiqdən sonra dəyişdirmək üçün dəstəyə müraciət edin' : undefined}><Input value={form.legalName} readOnly={locked} onChange={(e) => set('legalName', e.target.value)} /></Field>
              <Field className="md:col-span-3" label="Brend adı" error={errors.brandName} required><Input value={form.brandName} onChange={(e) => set('brandName', e.target.value)} /></Field>
              <Field className="md:col-span-2" label="VÖEN" error={errors.voen} required><Input inputMode="numeric" maxLength={10} value={form.voen ?? ''} readOnly={locked} onChange={(e) => set('voen', txt(e.target.value))} /></Field>
              <Field className="md:col-span-2" label="Fəaliyyət növü"><Select value={form.activityType} onChange={(e) => set('activityType', e.target.value)}>{activityTypes.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
              <Field className="md:col-span-2" label="Şəhər"><Select value={form.cityId ?? ''} onChange={(e) => set('cityId', txt(e.target.value))}><option value="">Seçin</option>{cities.data?.map((c) => <option key={c.id} value={c.id}>{c.nameAz}</option>)}</Select></Field>
              <Field className="md:col-span-4" label="Şirkət təsviri" error={errors.description} required helper="Marketplace-də şirkət səhifəsində göstərilir"><Textarea rows={5} value={form.description ?? ''} onChange={(e) => set('description', txt(e.target.value))} /></Field>
              <div className="grid gap-3 md:col-span-2">
                <div>
                  <p className="type-label mb-1.5 text-fg">Loqo</p>
                  <div className="flex items-center gap-3">
                    <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-card border border-line bg-page-alt">{form.logoFileId ? <img src={fileUrl(form.logoFileId)!} alt="Loqo" className="size-full object-contain" /> : <span className="text-xs text-muted">Yoxdur</span>}</div>
                    {canEdit && <label className="type-p-body cursor-pointer font-semibold text-primary hover:underline">Seç<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => e.target.files?.[0] && void upload(e.target.files[0], 'LOGO')} /></label>}
                  </div>
                </div>
                <div>
                  <p className="type-label mb-1.5 text-fg">Üz qabığı (cover)</p>
                  <div className="flex items-center gap-3">
                    <div className="flex h-16 w-28 shrink-0 items-center justify-center overflow-hidden rounded-card border border-line bg-page-alt">{form.coverFileId ? <img src={fileUrl(form.coverFileId)!} alt="Cover" className="size-full object-cover" /> : <span className="text-xs text-muted">Yoxdur</span>}</div>
                    {canEdit && <label className="type-p-body cursor-pointer font-semibold text-primary hover:underline">Seç<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => e.target.files?.[0] && void upload(e.target.files[0], 'COVER')} /></label>}
                    {canEdit && form.coverFileId && <button type="button" aria-label="Üz qabığını sil" onClick={() => set('coverFileId', null)} className="text-muted hover:text-danger"><Trash2 size={16} /></button>}
                  </div>
                </div>
              </div>
            </div>
          )}
          {tab === 'contact' && (
            <div className="grid gap-x-5 gap-y-4 md:grid-cols-6">
              <Field className="md:col-span-3" label="E-poçt" error={errors.email} required><Input type="email" value={form.email ?? ''} onChange={(e) => set('email', txt(e.target.value))} /></Field>
              <Field className="md:col-span-3" label="Telefon" error={errors.phone} required><Input type="tel" value={form.phone ?? ''} onChange={(e) => set('phone', txt(e.target.value))} placeholder="+994 12 345 67 89" /></Field>
              <Field className="md:col-span-4" label="Ünvan" error={errors.address} required><Input value={form.address ?? ''} onChange={(e) => set('address', txt(e.target.value))} /></Field>
              <Field className="md:col-span-2" label="WhatsApp"><Input type="tel" value={form.whatsapp ?? ''} onChange={(e) => set('whatsapp', txt(e.target.value))} /></Field>
              <Field className="md:col-span-2" label="Vebsayt"><Input value={form.website ?? ''} onChange={(e) => set('website', txt(e.target.value))} placeholder="https://" /></Field>
              <Field className="md:col-span-2" label="Instagram"><Input value={form.instagram ?? ''} onChange={(e) => set('instagram', txt(e.target.value))} placeholder="@" /></Field>
              <Field className="md:col-span-2" label="Facebook"><Input value={form.facebook ?? ''} onChange={(e) => set('facebook', txt(e.target.value))} /></Field>
              <div className="border-t border-line pt-4 md:col-span-6"><h3 className="type-p-card text-fg">Nümayəndə</h3><p className="type-p-body text-fg-2">Qeydiyyat məsələlərində əlaqə saxlanılacaq şəxs.</p></div>
              <Field className="md:col-span-2" label="Ad və soyad" error={errors.representativeName} required><Input value={form.representativeName ?? ''} onChange={(e) => set('representativeName', txt(e.target.value))} /></Field>
              <Field className="md:col-span-2" label="Vəzifə"><Input value={form.representativePosition ?? ''} onChange={(e) => set('representativePosition', txt(e.target.value))} /></Field>
              <Field className="md:col-span-2" label="Telefon"><Input type="tel" value={form.representativePhone ?? ''} onChange={(e) => set('representativePhone', txt(e.target.value))} /></Field>
            </div>
          )}
          {tab === 'documents' && <DocumentsTab canEdit={canEdit} onChanged={refreshLists} />}
          {tab === 'bank' && <BankTab canEdit={canEdit} onChanged={refreshLists} />}
          {tab === 'services' && <ServicesTab company={company} canEdit={canEdit} onSaved={() => void refreshCompany()} />}
          {tab === 'history' && <HistoryTab />}
        </fieldset>
        {formTab && canEdit && (
          <footer className="flex items-center justify-between gap-3 border-t border-line px-4 py-3 md:px-6">
            <span role="status" className="type-caption text-muted">{dirty ? 'Saxlanılmamış dəyişikliklər var' : 'Hamısı saxlanılıb'}</span>
            <div className="flex gap-3">
              <Button variant="tertiary" disabled={!dirty || save.isPending} onClick={() => { setForm(JSON.parse(saved.current)); setErrors({}); }}>Ləğv et</Button>
              <Button loading={save.isPending} disabled={!dirty} onClick={() => save.mutate()}>Saxla</Button>
            </div>
          </footer>
        )}
        {!canEdit && formTab && <div className="border-t border-line px-6 py-3"><Alert tone="info">Redaktə üçün icazəniz yoxdur.</Alert></div>}
      </Card>

      <ConfirmDialog open={blocker.state === 'blocked'} onClose={() => blocker.reset?.()} onConfirm={() => blocker.proceed?.()} destructive title="Səhifədən çıxmaq istəyirsiniz?" description="Saxlanılmamış dəyişikliklər var. Çıxsanız itə bilər." confirmLabel="Çıx" cancelLabel="Qal" />
    </div>
  );
}

export function CompanyPage() {
  const q = useQuery({ queryKey: ['company', 'profile'], queryFn: () => api.get<CompanyView>(`${B}/company`), staleTime: 0, gcTime: 0 });
  if (q.isLoading) return <div className="mx-auto grid max-w-[1280px] gap-6 lg:grid-cols-[320px_1fr]"><Skeleton className="h-96 w-full" /><Skeleton className="h-96 w-full" /></div>;
  if (q.isError || !q.data) return <Alert tone="danger" title="Şirkət məlumatı yüklənmədi">{errorMessage(q.error)}</Alert>;
  return <Page initial={q.data} />;
}
