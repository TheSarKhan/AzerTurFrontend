import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, ConfirmDialog, Dialog, Drawer, Field, FormStack, Input, ProgressRing, Select, Skeleton, Textarea, categorical, formatDate, statusColors, useToast } from '@aztrip/ui';
import type { BankAccount, CompanyDocument, CompanyForm, CompanyHistoryItem, CompanyView, UploadedFile } from '@aztrip/api';
import { errorMessage, isApiError } from '@aztrip/api';
import { BookOpen, Building2, Camera, Check, ChevronRight, CircleCheck, CircleDot, CreditCard, Eye, FileText, History, Layers, Mail, Mountain, Pencil, Plane, Send, Timer, TriangleAlert, Trash2, User, Bus, Shield, Car, MapPinned, BedDouble, type LucideIcon } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { useAuth } from '../../auth/AuthProvider';
import { api, B } from '../../lib/api';
import { activityTypes, companyStatusExplain, companyStatusLabels } from '../../lib/labels';
import { fileUrl, useCategories, useCities } from '../../lib/reference';
import { BankTab, CategoriesPanel, DocumentsTab, HistoryTab, HoldPanel } from './Tabs';
import { EmailField } from '../../components/EmailField';
import { EMAIL_HINT, emailIssue } from '../../lib/email';

type Section = 'basic' | 'contact' | 'categories' | 'hold' | 'banks' | 'documents' | 'history';

const formOf = (c: CompanyView): CompanyForm => ({
  legalName: c.legalName, brandName: c.brandName, voen: c.voen, activityType: c.activityType, description: c.description, address: c.address, cityId: c.cityId, email: c.email, phone: c.phone,
  website: c.website, instagram: c.instagram, facebook: c.facebook, whatsapp: c.whatsapp, representativeName: c.representativeName, representativePhone: c.representativePhone,
  representativePosition: c.representativePosition, logoFileId: c.logoFileId, coverFileId: c.coverFileId,
});
const txt = (v: string): string | null => (v.trim() === '' ? null : v);

const categoryIcon: Record<string, LucideIcon> = {
  INTERNATIONAL_TOUR: Plane, DOMESTIC_TOUR: Mountain, EXCURSION: Camera, FLIGHT: Plane, HOTEL: BedDouble, VISA: FileText, INSURANCE: Shield, TRANSFER: Bus, CAR_RENTAL: Car, CUSTOM_TOUR: MapPinned,
};

/** Status as a soft tinted label with an icon, as in the approved design. */
function StatusLabel({ status }: { status: string }) {
  const tone = status === 'APPROVED' ? 'bg-[#DCFCE7] text-[#15803D]' : status === 'REJECTED' || status === 'SUSPENDED' ? 'bg-[#FEE2E2] text-[#B91C1C]' : status === 'DEACTIVATED' || status === 'DRAFT' ? 'bg-page-alt text-fg-2' : 'bg-[#FEF3C7] text-[#A16207]';
  const Icon = status === 'APPROVED' ? CircleCheck : status === 'REJECTED' || status === 'SUSPENDED' ? TriangleAlert : CircleDot;
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold ${tone}`}><Icon size={16} aria-hidden="true" />{companyStatusLabels[status] ?? status}</span>;
}

function Row({ icon: Icon, title, subtitle, onClick, children }: { icon: LucideIcon; title: string; subtitle: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="group grid w-full grid-cols-[48px_minmax(0,1fr)_20px] items-center gap-4 rounded-card border border-line bg-white p-3.5 text-left transition-colors hover:border-line-input hover:bg-page-alt/60 md:grid-cols-[48px_minmax(0,1fr)_minmax(0,1.1fr)_20px]">
      <span className="flex size-12 items-center justify-center rounded-control bg-[#FFEDD5] text-[#C2410C] [&>svg]:size-6" aria-hidden="true"><Icon /></span>
      <span className="min-w-0">
        <span className="type-p-card block text-fg">{title}</span>
        <span className="type-p-body line-clamp-2 block text-fg-2">{subtitle}</span>
      </span>
      <span className="col-span-3 min-w-0 border-line text-sm md:col-span-1 md:border-l md:pl-4">{children}</span>
      <ChevronRight size={18} className="hidden text-muted group-hover:text-fg md:block" aria-hidden="true" />
    </button>
  );
}

const muted = (s: string) => <span className="text-fg-2">{s}</span>;

function SupportDialog({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const [subject, setSubject] = useState('Şirkət profili');
  const [message, setMessage] = useState('');
  const send = useMutation({
    mutationFn: () => api.post(`${B}/support`, { subject: subject.trim(), message: message.trim(), category: 'GENERAL' }),
    onSuccess: () => { toast.show({ tone: 'success', title: 'Müraciətiniz göndərildi', description: 'Cavab e-poçtunuza və bildirişlərə gələcək.' }); onClose(); },
    onError: (e) => toast.show({ tone: 'danger', title: errorMessage(e) }),
  });
  return (
    <Dialog open onClose={onClose} title="Dəstəyə yazın" description="Şirkət profili və qeydiyyatla bağlı sualınızı yazın."
      footer={<><Button variant="secondary" onClick={onClose}>Ləğv et</Button><Button onClick={() => send.mutate()} loading={send.isPending} disabled={!subject.trim() || !message.trim()}>Göndər</Button></>}>
      <FormStack>
        <Field label="Mövzu" required><Input value={subject} maxLength={200} onChange={(e) => setSubject(e.target.value)} /></Field>
        <Field label="Mesaj" required><Textarea rows={5} value={message} maxLength={5000} onChange={(e) => setMessage(e.target.value)} autoFocus /></Field>
      </FormStack>
    </Dialog>
  );
}

function Page({ initial }: { initial: CompanyView }) {
  const { can, reload } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();
  const cities = useCities(null);
  const cats = useCategories();
  const [params, setParams] = useSearchParams();
  const section = (params.get('s') as Section | null) ?? null;
  const [company, setCompany] = useState(initial);
  const [form, setForm] = useState<CompanyForm>(formOf(initial));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [discard, setDiscard] = useState(false);
  const [help, setHelp] = useState(false);
  const saved = useRef(JSON.stringify(formOf(initial)));
  const canEdit = can('settings.update') && company.status !== 'DEACTIVATED';
  const dirty = JSON.stringify(form) !== saved.current;
  const locked = company.status === 'APPROVED' || company.status === 'SUSPENDED';

  const docs = useQuery({ queryKey: ['company', 'documents'], queryFn: () => api.get<CompanyDocument[]>(`${B}/company/documents`) });
  const banks = useQuery({ queryKey: ['company', 'banks'], queryFn: () => api.get<BankAccount[]>(`${B}/company/bank-accounts`) });
  const history = useQuery({ queryKey: ['company', 'history'], queryFn: () => api.get<CompanyHistoryItem[]>(`${B}/company/history`) });

  const refreshCompany = useCallback(async () => {
    const c = await api.get<CompanyView>(`${B}/company`);
    setCompany(c);
    void qc.invalidateQueries({ queryKey: ['company'] });
    await reload();
  }, [qc, reload]);
  const refreshAll = () => { void docs.refetch(); void banks.refetch(); void refreshCompany(); };

  const open = (s: Section) => setParams({ s }, { replace: true });
  const close = () => { setErrors({}); setForm(JSON.parse(saved.current)); setParams({}, { replace: true }); };
  const requestClose = () => (dirty ? setDiscard(true) : close());

  const save = useMutation({
    mutationFn: () => api.put<CompanyView>(`${B}/company`, { ...form, brandName: form.brandName.trim() }),
    onSuccess: (c) => { setCompany(c); saved.current = JSON.stringify(formOf(c)); setForm(formOf(c)); setErrors({}); void reload(); toast.show({ tone: 'success', title: 'Dəyişikliklər saxlanıldı' }); setParams({}, { replace: true }); },
    onError: (e) => {
      if (isApiError(e) && Object.keys(e.fields).length) setErrors(e.fields);
      toast.show({ tone: 'danger', title: 'Saxlamaq alınmadı', description: errorMessage(e) });
    },
  });
  const submit = useMutation({
    mutationFn: () => api.post<CompanyView>(`${B}/company/submit`),
    onSuccess: (c) => { setCompany(c); void reload(); void qc.invalidateQueries({ queryKey: ['company'] }); toast.show({ tone: 'success', title: 'Qeydiyyat yoxlamaya göndərildi' }); },
    onError: (e) => toast.show({ tone: 'danger', title: isApiError(e) && e.code === 'COMPANY_INCOMPLETE' ? 'Qeydiyyat məlumatları tam deyil' : errorMessage(e), description: isApiError(e) && e.code === 'COMPANY_INCOMPLETE' ? Object.values(e.fields).join('. ') : undefined }),
  });
  const resend = useMutation({
    mutationFn: () => api.post(`${B}/auth/resend-verification`),
    onSuccess: () => toast.show({ tone: 'success', title: 'Təsdiq məktubu göndərildi' }),
    onError: (e) => toast.show({ tone: 'danger', title: errorMessage(e) }),
  });

  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  const set = <K extends keyof CompanyForm>(k: K, v: CompanyForm[K]) => setForm((f) => ({ ...f, [k]: v }));
  async function upload(file: File, purpose: 'LOGO' | 'COVER') {
    try {
      const f = new FormData();
      f.append('file', file);
      f.append('purpose', purpose);
      set(purpose === 'LOGO' ? 'logoFileId' : 'coverFileId', (await api.upload<UploadedFile>(`${B}/files`, f)).id);
    } catch (e) {
      toast.show({ tone: 'danger', title: errorMessage(e) });
    }
  }

  // ---- completion ----
  const docCount = docs.data?.length ?? 0;
  const bankCount = banks.data?.length ?? 0;
  const parts = [
    company.emailVerified, Boolean(company.legalName && company.voen), Boolean(company.description), Boolean(company.address), Boolean(company.phone), Boolean(company.email),
    Boolean(company.representativeName), company.categoryIds.length > 0, bankCount > 0, docCount > 0,
  ];
  const percent = Math.round((parts.filter(Boolean).length / parts.length) * 100);
  const groups = [
    { label: 'Əsas məlumatlar', todo: 'Əsas məlumatları tamamlayın', ok: Boolean(company.legalName && company.voen && company.description), s: 'basic' as Section },
    { label: 'Əlaqə məlumatları', todo: 'Əlaqə məlumatlarını tamamlayın', ok: Boolean(company.address && company.phone && company.email && company.representativeName), s: 'contact' as Section },
    { label: 'Xidmətlər', todo: 'Xidmət kateqoriyası seçin', ok: company.categoryIds.length > 0, s: 'categories' as Section },
    { label: 'Bank hesabı', todo: 'Bank hesabı əlavə edin', ok: bankCount > 0, s: 'banks' as Section },
    { label: 'Sənədlər', todo: 'Sənəd yükləyin', ok: docCount > 0, s: 'documents' as Section },
  ];
  const ready = percent === 100;
  const canSubmit = (company.status === 'DRAFT' || company.status === 'REVISION_REQUIRED') && canEdit;
  const pendingStatus = company.status === 'DRAFT' || company.status === 'REVISION_REQUIRED';

  const catNames = company.categoryIds.map((id) => ({ id, ...cats.data?.find((c) => c.id === id) })).filter((c) => c.nameAz);
  const activity = activityTypes.find(([v]) => v === company.activityType)?.[1] ?? company.activityType;
  const city = cities.data?.find((c) => c.id === company.cityId)?.nameAz;
  const primaryBank = banks.data?.find((b) => b.primary) ?? banks.data?.[0];
  const lastChange = history.data?.[0];
  const marketplace = (import.meta.env.VITE_MARKETPLACE_URL as string | undefined) ?? 'https://aztrip.online';

  const drawerTitle: Record<Section, string> = { basic: 'Əsas məlumatlar', contact: 'Əlaqə məlumatları', categories: 'Təklif etdiyiniz xidmətlər', hold: 'Rezervasiya ayarları', banks: 'Bank hesabları', documents: 'Sənədlər', history: 'Status tarixçəsi' };
  const formSection = section === 'basic' || section === 'contact';

  return (
    <div className="mx-auto w-full max-w-[1280px]">
      <div className="mb-5">
        <h1 className="type-p-title text-fg">Şirkət profili</h1>
        <p className="type-p-body mt-1 text-fg-2">Şirkətinizin məlumatlarını idarə edin və AzTrip platformasında görünüşünü tamamlayın.</p>
      </div>

      <Card className="mb-6">
        <div className="flex flex-wrap items-center gap-5">
          <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-card bg-[#FFEDD5] text-[#C2410C]">
            {company.logoFileId ? <img src={fileUrl(company.logoFileId)!} alt="Şirkət loqosu" className="size-full object-contain" /> : <Building2 size={44} aria-hidden="true" />}
          </div>
          <div className="min-w-0 flex-1 basis-80">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="type-p-section truncate text-fg">{company.legalName}</h2>
              <StatusLabel status={company.status} />
            </div>
            <p className="type-p-body mt-1 flex flex-wrap items-center gap-x-3 text-fg-2">
              {company.voen && <span>VÖEN: {company.voen}</span>}
              {company.voen && <span className="h-4 w-px bg-line-input" aria-hidden="true" />}
              <span>{activity}</span>
            </p>
            {company.description && <p className="type-p-body mt-2 line-clamp-2 text-fg-2">{company.description}</p>}
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" size="lg" iconStart={<Eye size={18} />} disabled={company.status !== 'APPROVED'} title={company.status !== 'APPROVED' ? 'Şirkət təsdiqləndikdən sonra açılır' : undefined} onClick={() => window.open(`${marketplace}/companies/${company.slug}`, '_blank', 'noopener')}>İctimai görünüşə bax</Button>
            {canEdit && <Button size="lg" iconStart={<Pencil size={18} />} onClick={() => open('basic')}>Profili redaktə et</Button>}
          </div>
        </div>
      </Card>

      {(pendingStatus || company.status === 'REJECTED' || company.status === 'SUSPENDED' || company.status === 'PENDING_REVIEW' || company.status === 'UNDER_REVIEW') && (
        <Alert className="mb-6" tone={company.status === 'REJECTED' || company.status === 'SUSPENDED' ? 'danger' : pendingStatus ? 'warning' : 'info'} title={`Status: ${companyStatusLabels[company.status]}`}>
          {companyStatusExplain[company.status]}{company.statusReason ? ` Səbəb: ${company.statusReason}` : ''}
        </Alert>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card>
          <h2 className="type-p-section mb-4 text-fg">Şirkət məlumatları</h2>
          <div className="flex flex-col gap-3">
            <Row icon={Building2} title="Əsas məlumatlar" subtitle="Şirkət adı, VÖEN, fəaliyyət növü və təsvir." onClick={() => open('basic')}>
              <p className="font-semibold text-fg">{company.brandName}</p>
              <p className="text-fg-2">{company.voen ? `VÖEN: ${company.voen}` : 'VÖEN daxil edilməyib'}</p>
            </Row>
            <Row icon={User} title="Əlaqə məlumatları" subtitle="E-poçt, telefon, ünvan və sosial şəbəkələr." onClick={() => open('contact')}>
              <p className="truncate font-semibold text-fg">{company.email ?? 'E-poçt daxil edilməyib'}</p>
              <p className="truncate text-fg-2">{[company.phone, city ?? company.address].filter(Boolean).join(', ') || 'Telefon və ünvan daxil edilməyib'}</p>
            </Row>
            <Row icon={Layers} title="Təklif etdiyiniz xidmətlər" subtitle="Səyahət və tur kateqoriyalarını seçin." onClick={() => open('categories')}>
              {catNames.length === 0 ? muted('Kateqoriya seçilməyib') : (
                <span className="flex flex-wrap gap-1.5">
                  {catNames.slice(0, 3).map((c) => { const Icon = categoryIcon[c.code ?? ''] ?? Layers; return <span key={c.id} className="inline-flex items-center gap-1 rounded-full border border-[#FED7AA] bg-selected px-2.5 py-1 text-xs font-semibold text-primary"><Icon size={13} aria-hidden="true" />{c.nameAz}</span>; })}
                  {catNames.length > 3 && <span className="inline-flex items-center rounded-full border border-line bg-white px-2.5 py-1 text-xs font-semibold text-fg-2">+{catNames.length - 3}</span>}
                </span>
              )}
            </Row>
            <Row icon={Timer} title="Rezervasiya ayarları" subtitle="Sorğuların saxlanma müddəti və standartlar." onClick={() => open('hold')}>
              <span className="inline-flex items-center rounded-full border border-line bg-page-alt px-3 py-1 text-sm font-semibold text-fg">Saxlanma müddəti: {company.holdHours} saat</span>
            </Row>
            <Row icon={CreditCard} title="Bank hesabları" subtitle="Ödəniş və hesablaşma üçün bank rekvizitləri." onClick={() => open('banks')}>
              {primaryBank ? <><p className="font-semibold text-fg">{primaryBank.bankName}{bankCount > 1 ? ` və daha ${bankCount - 1}` : ''}</p><p className="num truncate text-fg-2">{primaryBank.iban.slice(0, 4)} … {primaryBank.iban.slice(-4)}, {primaryBank.currency}</p></> : muted('Hesab əlavə edilməyib')}
            </Row>
            <Row icon={FileText} title="Sənədlər" subtitle="VÖEN, lisenziya və digər sənədlər." onClick={() => open('documents')}>
              {docCount > 0 ? <><p className="font-semibold text-fg">{docCount} sənəd</p><p className="text-fg-2">{docs.data?.filter((d) => d.status === 'ACCEPTED').length ?? 0} qəbul edilib</p></> : muted('Sənəd yüklənməyib')}
            </Row>
            <Row icon={History} title="Status tarixçəsi" subtitle="Yoxlama və təsdiq mərhələləri." onClick={() => open('history')}>
              {lastChange ? <><p className="font-semibold text-fg">{companyStatusLabels[lastChange.toStatus] ?? lastChange.toStatus}</p><p className="text-fg-2">{formatDate(lastChange.createdAt)}</p></> : muted('Hələlik qeyd yoxdur')}
            </Row>
          </div>
        </Card>

        <div className="flex flex-col gap-6">
          <Card>
            <h2 className="type-p-section mb-4 text-fg">Profilin tamamlanma dərəcəsi</h2>
            <div className="mb-5 flex items-center gap-4">
              <ProgressRing value={percent} size={96} label="Profilin tamamlanma dərəcəsi" color={ready ? statusColors.success : categorical[0]} />
              <div>
                <p className="type-p-card text-fg">{ready ? 'Profiliniz hazırdır!' : percent >= 70 ? 'Profiliniz demək olar ki, hazırdır' : 'Profil tamamlanmayıb'}</p>
                <p className="type-p-body text-fg-2">{ready ? 'Bütün məlumatlar daxil edilib.' : 'Daha etibarlı görünüş üçün qalan məlumatları tamamlayın.'}</p>
              </div>
            </div>
            <ul className="flex flex-col gap-3">
              {!company.emailVerified && (
                <li className="flex items-center gap-3 text-sm">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-line-input bg-white" aria-label="Çatışmır" />
                  <span className="flex-1 font-medium text-fg"><Mail size={14} className="mr-1.5 inline" aria-hidden="true" />E-poçtu təsdiqləyin</span>
                  <Button size="sm" variant="tertiary" loading={resend.isPending} onClick={() => resend.mutate()} className="h-8 px-2">Göndər</Button>
                </li>
              )}
              {groups.map((g) => (
                <li key={g.label}>
                  <button type="button" onClick={() => open(g.s)} className="flex w-full items-center gap-3 text-left text-sm">
                    {g.ok ? <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-success text-white" aria-label="Tamamdır"><Check size={14} strokeWidth={3} /></span> : <span className="size-6 shrink-0 rounded-full border border-line-input bg-white" aria-label="Çatışmır" />}
                    <span className={g.ok ? 'text-fg-2' : 'font-medium text-fg hover:underline'}>{g.ok ? g.label : g.todo}</span>
                  </button>
                </li>
              ))}
            </ul>
            {canSubmit && (
              <Button className="mt-5" fullWidth size="lg" iconStart={<Send size={18} />} loading={submit.isPending} disabled={!ready} title={!ready ? 'Hazırlıq siyahısını tamamlayın' : undefined} onClick={() => submit.mutate()}>Yoxlamaya göndər</Button>
            )}
          </Card>

          <button type="button" onClick={() => setHelp(true)} className="group flex w-full items-center gap-4 rounded-card border border-line bg-white p-4 text-left hover:bg-page-alt/60">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-control bg-[#FFEDD5] text-[#C2410C]" aria-hidden="true"><BookOpen size={24} /></span>
            <span className="min-w-0 flex-1"><span className="type-p-card block text-fg">Kömək</span><span className="type-p-body block text-fg-2">Şirkət profili ilə bağlı suallarınız var?</span></span>
            <ChevronRight size={18} className="text-muted group-hover:text-fg" aria-hidden="true" />
          </button>
        </div>
      </div>

      <Drawer
        open={section !== null}
        onClose={requestClose}
        title={section ? drawerTitle[section] : ''}
        width={section === 'banks' || section === 'documents' ? 760 : 560}
        footer={formSection && canEdit ? <><Button variant="secondary" onClick={requestClose}>Ləğv et</Button><Button loading={save.isPending} disabled={!dirty} onClick={() => { if (emailIssue(form.email)) { setErrors({ email: EMAIL_HINT }); toast.show({ tone: 'danger', title: EMAIL_HINT }); return; } save.mutate(); }}>Saxla</Button></> : undefined}
      >
        {section === 'basic' && (
          <FormStack>
            <Field label="Rəsmi ad" error={errors.legalName} required helper={locked ? 'Təsdiqdən sonra dəyişdirmək üçün dəstəyə müraciət edin' : undefined}><Input value={form.legalName} readOnly={locked || !canEdit} onChange={(e) => set('legalName', e.target.value)} /></Field>
            <Field label="Brend adı" error={errors.brandName} required><Input value={form.brandName} readOnly={!canEdit} onChange={(e) => set('brandName', e.target.value)} /></Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="VÖEN" error={errors.voen} required><Input inputMode="numeric" maxLength={10} value={form.voen ?? ''} readOnly={locked || !canEdit} onChange={(e) => set('voen', txt(e.target.value))} /></Field>
              <Field label="Fəaliyyət növü"><Select value={form.activityType} disabled={!canEdit} onChange={(e) => set('activityType', e.target.value)}>{activityTypes.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
              <Field label="Şəhər"><Select value={form.cityId ?? ''} disabled={!canEdit} onChange={(e) => set('cityId', txt(e.target.value))}><option value="">Seçin</option>{cities.data?.map((c) => <option key={c.id} value={c.id}>{c.nameAz}</option>)}</Select></Field>
            </div>
            <Field label="Şirkət təsviri" error={errors.description} required helper="Marketplace-də şirkət səhifəsində göstərilir"><Textarea rows={5} value={form.description ?? ''} readOnly={!canEdit} onChange={(e) => set('description', txt(e.target.value))} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="type-label mb-1.5 text-fg">Loqo</p>
                <div className="flex items-center gap-3">
                  <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-card border border-line bg-page-alt">{form.logoFileId ? <img src={fileUrl(form.logoFileId)!} alt="Loqo" className="size-full object-contain" /> : <span className="text-xs text-muted">Yoxdur</span>}</div>
                  {canEdit && <label className="type-p-body cursor-pointer font-semibold text-primary hover:underline">Seç<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => e.target.files?.[0] && void upload(e.target.files[0], 'LOGO')} /></label>}
                </div>
              </div>
              <div>
                <p className="type-label mb-1.5 text-fg">Üz qabığı</p>
                <div className="flex items-center gap-3">
                  <div className="flex h-16 w-28 shrink-0 items-center justify-center overflow-hidden rounded-card border border-line bg-page-alt">{form.coverFileId ? <img src={fileUrl(form.coverFileId)!} alt="Üz qabığı" className="size-full object-cover" /> : <span className="text-xs text-muted">Yoxdur</span>}</div>
                  {canEdit && <label className="type-p-body cursor-pointer font-semibold text-primary hover:underline">Seç<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => e.target.files?.[0] && void upload(e.target.files[0], 'COVER')} /></label>}
                  {canEdit && form.coverFileId && <button type="button" aria-label="Üz qabığını sil" onClick={() => set('coverFileId', null)} className="text-muted hover:text-danger"><Trash2 size={16} /></button>}
                </div>
              </div>
            </div>
          </FormStack>
        )}
        {section === 'contact' && (
          <FormStack>
            <div className="grid gap-4 sm:grid-cols-2">
              <EmailField value={form.email ?? ''} readOnly={!canEdit} onChange={(v) => set('email', txt(v))} error={errors.email} required />
              <Field label="Telefon" error={errors.phone} required><Input type="tel" value={form.phone ?? ''} readOnly={!canEdit} onChange={(e) => set('phone', txt(e.target.value))} placeholder="+994 12 345 67 89" /></Field>
            </div>
            <Field label="Ünvan" error={errors.address} required><Input value={form.address ?? ''} readOnly={!canEdit} onChange={(e) => set('address', txt(e.target.value))} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="WhatsApp"><Input type="tel" value={form.whatsapp ?? ''} readOnly={!canEdit} onChange={(e) => set('whatsapp', txt(e.target.value))} /></Field>
              <Field label="Vebsayt"><Input value={form.website ?? ''} readOnly={!canEdit} onChange={(e) => set('website', txt(e.target.value))} placeholder="https://" /></Field>
              <Field label="Instagram"><Input value={form.instagram ?? ''} readOnly={!canEdit} onChange={(e) => set('instagram', txt(e.target.value))} /></Field>
              <Field label="Facebook"><Input value={form.facebook ?? ''} readOnly={!canEdit} onChange={(e) => set('facebook', txt(e.target.value))} /></Field>
            </div>
            <div className="border-t border-line pt-4"><h3 className="type-p-card text-fg">Nümayəndə</h3><p className="type-p-body text-fg-2">Qeydiyyat məsələlərində əlaqə saxlanılacaq şəxs.</p></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Ad və soyad" error={errors.representativeName} required><Input value={form.representativeName ?? ''} readOnly={!canEdit} onChange={(e) => set('representativeName', txt(e.target.value))} /></Field>
              <Field label="Vəzifə"><Input value={form.representativePosition ?? ''} readOnly={!canEdit} onChange={(e) => set('representativePosition', txt(e.target.value))} /></Field>
              <Field label="Telefon"><Input type="tel" value={form.representativePhone ?? ''} readOnly={!canEdit} onChange={(e) => set('representativePhone', txt(e.target.value))} /></Field>
            </div>
          </FormStack>
        )}
        {section === 'categories' && <CategoriesPanel company={company} canEdit={canEdit} onSaved={() => { void refreshCompany(); }} />}
        {section === 'hold' && <HoldPanel company={company} canEdit={canEdit} onSaved={() => { void refreshCompany(); }} />}
        {section === 'banks' && <BankTab canEdit={canEdit} onChanged={refreshAll} />}
        {section === 'documents' && <DocumentsTab canEdit={canEdit} onChanged={refreshAll} />}
        {section === 'history' && <HistoryTab />}
      </Drawer>

      <ConfirmDialog open={discard} onClose={() => setDiscard(false)} onConfirm={() => { setDiscard(false); close(); }} destructive title="Dəyişikliklər saxlanılmayıb" description="Bağlasanız, etdiyiniz dəyişikliklər itəcək." confirmLabel="Bağla" cancelLabel="Redaktəyə qayıt" />
      {help && <SupportDialog onClose={() => setHelp(false)} />}
    </div>
  );
}

export function CompanyPage() {
  const q = useQuery({ queryKey: ['company', 'profile'], queryFn: () => api.get<CompanyView>(`${B}/company`), staleTime: 0, gcTime: 0 });
  if (q.isLoading) return <div className="mx-auto max-w-[1280px]"><Skeleton className="mb-6 h-36 w-full" /><div className="grid gap-6 xl:grid-cols-[1fr_360px]"><Skeleton className="h-96 w-full" /><Skeleton className="h-96 w-full" /></div></div>;
  if (q.isError || !q.data) return <Alert tone="danger" title="Şirkət məlumatı yüklənmədi">{errorMessage(q.error)}</Alert>;
  return <Page initial={q.data} />;
}
