import { BarChart3, Bell, Building2, CalendarCheck, Download, FileText, Inbox, LayoutDashboard, LayoutGrid, List, MapPinned, Plus, Settings, Trash2, Users, UserCog, Wallet, SlidersHorizontal } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import {
  Alert, AppShell, Breadcrumbs, Button, ButtonLink, Card, CardHeader, Checkbox, Combobox, ConfirmDialog, DataTable, DatePicker, DateRangePicker, DescriptionList, Dialog, Drawer, EmptyState, Field, FileDropzone, FormStack,
  Illustration, Input, KpiCard, Logo, Menu, PageHeader, Pagination, PasswordInput, RadioGroup, SearchInput, SegmentedControl, Select, Skeleton, Spinner, StatusText, Tabs, Textarea, Toolbar, TourCard, TravelerCounter, Tooltip, IconButton,
  formatMoney, formatDate, useToast, type Column, type DateRange, type IllustrationName, type SortState, type Travelers,
} from '@aztrip/ui';

const colors = [
  ['Brend narıncı', '#F97316', 'bg-brand'], ['Əsas əməliyyat', '#C2410C', 'bg-primary'], ['Hover', '#9A3412', 'bg-primary-hover'], ['Seçilmiş səth', '#FFF7ED', 'bg-selected'],
  ['Əsas mətn', '#18212F', 'bg-fg'], ['İkinci mətn', '#4B5563', 'bg-fg-2'], ['Köməkçi mətn', '#6B7280', 'bg-muted'], ['Alternativ fon', '#F5F6F8', 'bg-page-alt'],
  ['Sərhəd', '#E5E7EB', 'bg-line'], ['Uğur', '#15803D', 'bg-success'], ['Xəbərdarlıq', '#A16207', 'bg-warning'], ['Xəta', '#B91C1C', 'bg-danger'], ['Məlumat', '#1D4ED8', 'bg-info'],
] as const;

function Block({ id, title, description, children }: { id: string; title: string; description?: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6 border-b border-line py-10 last:border-0">
      <h2 className="type-p-section text-fg">{title}</h2>
      {description && <p className="type-p-body mt-1 mb-6 max-w-2xl text-fg-2">{description}</p>}
      {!description && <div className="mb-6" />}
      {children}
    </section>
  );
}

interface Row { id: string; code: string; customer: string; service: string; status: string; tone: 'success' | 'warning' | 'danger' | 'info'; total: number }
const rows: Row[] = [
  { id: '1', code: 'AZT-2026-100231', customer: 'Aysel Quliyeva', service: 'Qəbələdə təbiət və dağ mənzərələri', status: 'Təsdiqlənib', tone: 'success', total: 468 },
  { id: '2', code: 'AZT-2026-100232', customer: 'Elnur Hüseynov', service: 'İstanbulda şəhər tətili', status: 'Təsdiq gözləyir', tone: 'warning', total: 1980.5 },
  { id: '3', code: 'AZT-2026-100233', customer: 'Nigar Əliyeva', service: 'Şəki xan sarayı və ipək yolu', status: 'Ləğv edilib', tone: 'danger', total: 230 },
  { id: '4', code: 'AZT-2026-100234', customer: 'Kamran Məmmədov', service: 'Dubay: səhra safari və şəhər turu', status: 'Yeni', tone: 'info', total: 2360 },
];

export function App() {
  if (location.hash === '#shell') return <ShellDemo />;
  return <Gallery />;
}

function Gallery() {
  const toast = useToast();
  const [tab, setTab] = useState('all');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<SortState>('createdAt,desc');
  const [selected, setSelected] = useState<string[]>([]);
  const [page, setPage] = useState(3);
  const [dlg, setDlg] = useState<'none' | 'standard' | 'confirm' | 'drawer'>('none');
  const [date, setDate] = useState<string | null>(null);
  const [range, setRange] = useState<DateRange>({ from: null, to: null });
  const [pax, setPax] = useState<Travelers>({ adults: 2, children: 1, infants: 0 });
  const [city, setCity] = useState<string | null>(null);
  const [radio, setRadio] = useState<'cash' | 'bank' | null>('cash');
  const [fav, setFav] = useState(false);

  const columns: Column<Row>[] = [
    { key: 'code', header: 'Kod', sortKey: 'code', cell: (r) => <span className="font-semibold">{r.code}</span> },
    { key: 'customer', header: 'Müştəri', cell: (r) => r.customer },
    { key: 'service', header: 'Xidmət', hideOnMobile: true, cell: (r) => <span className="line-clamp-1">{r.service}</span> },
    { key: 'status', header: 'Status', cell: (r) => <StatusText tone={r.tone}>{r.status}</StatusText> },
    { key: 'total', header: 'Cəmi', align: 'right', sortKey: 'total', cell: (r) => formatMoney(r.total, 'AZN') },
    { key: 'actions', header: <span className="sr-only">Əməliyyatlar</span>, align: 'right', width: '56px', cell: () => <Menu label="Sətir əməliyyatları" trigger={<IconButton label="Əməliyyatlar"><span aria-hidden="true">⋯</span></IconButton>} items={[{ label: 'Bax', icon: <FileText size={16} /> }, { label: 'Yüklə', icon: <Download size={16} /> }, { label: 'Ləğv et', icon: <Trash2 size={16} />, destructive: true, separatorBefore: true }, { label: 'Silmək', disabled: true, reason: 'Bu əməliyyat üçün icazəniz yoxdur' }]} /> },
  ];

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10 md:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-8">
        <div>
          <Logo />
          <h1 className="type-p-title mt-6 text-fg">Komponent kitabxanası</h1>
          <p className="type-p-body mt-1 max-w-xl text-fg-2">Marketplace, Business və Admin tətbiqlərinin istifadə etdiyi ortaq komponentlər və dizayn tokenləri.</p>
        </div>
        <ButtonLink to="#shell" variant="secondary">AppShell nümunəsi</ButtonLink>
      </header>

      <Block id="tokens" title="Rənglər" description="Ağ və soyuq boz üstünlük təşkil edir, açıq narıncı yalnız yerli seçim vəziyyətləri üçündür.">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-7">
          {colors.map(([name, hex, cls]) => (
            <div key={name}>
              <div className={`${cls} h-14 rounded-item border border-line`} />
              <p className="mt-2 text-xs font-semibold text-fg">{name}</p>
              <p className="num text-xs text-muted">{hex}</p>
            </div>
          ))}
        </div>
      </Block>

      <Block id="type" title="Tipoqrafiya" description="Plus Jakarta Sans. Azərbaycan hərfləri: ə ı ö ü ş ç ğ İ Ə Ö Ü Ş Ç Ğ.">
        <div className="divide-y divide-line">
          <div className="py-3"><p className="type-display text-fg">Səyahətini kəşf et</p></div>
          <div className="py-3"><p className="type-title text-fg">Qəbələdə təbiət turu</p></div>
          <div className="py-3"><p className="type-section text-fg">Populyar istiqamətlər</p></div>
          <div className="py-3"><p className="type-p-title text-fg">Rezervasiyalar</p></div>
          <div className="py-3"><p className="type-p-section text-fg">Son fəaliyyətlər</p></div>
          <div className="py-3"><p className="type-body text-fg-2">Gövdə mətni 16/24. Şirkət sorğunu təsdiqləyənə qədər ödəniş alınmır.</p></div>
          <div className="py-3"><p className="type-p-body text-fg-2">Panel mətni 14/22. Maliyyə rəqəmləri cədvəl rəqəmləri ilə düzülür: <span className="num font-semibold text-fg">1 234,50 ₼</span></p></div>
        </div>
      </Block>

      <Block id="buttons" title="Düymələr" description="Bir fəaliyyət qrupunda yalnız bir əsas düymə. Hündürlüklər 36, 44, 48 və 52 piksel.">
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-3">
            <Button>Əsas düymə</Button><Button variant="secondary">İkinci dərəcəli</Button><Button variant="tertiary">Mətn düyməsi</Button><Button variant="danger">Sil</Button>
            <Button disabled>Deaktiv</Button><Button loading>Yüklənir</Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm">Kiçik 36</Button><Button size="md">Orta 44</Button><Button size="lg">Böyük 48</Button><Button size="xl">Axtar 52</Button>
            <Button iconStart={<Plus size={18} />}>Yeni xidmət</Button><Button variant="secondary" iconStart={<Download size={18} />}>İxrac</Button>
            <Tooltip label="Bildirişlər"><IconButton label="Bildirişlər" variant="bordered"><Bell size={20} /></IconButton></Tooltip>
          </div>
        </div>
      </Block>

      <Block id="forms" title="Form elementləri" description="Etiket həmişə nəzarətin üstündədir, placeholder etiketi əvəz etmir. Xəta sahənin altında yazılır.">
        <Card className="max-w-3xl">
          <FormStack>
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="Ad və soyad" required><Input placeholder="Məsələn, Aysel Quliyeva" /></Field>
              <Field label="Telefon" helper="Əlaqə üçün istifadə olunacaq"><Input placeholder="+994 50 123 45 67" inputMode="tel" /></Field>
              <Field label="E-poçt" error="E-poçt ünvanı düzgün deyil" required><Input defaultValue="aysel@" type="email" /></Field>
              <Field label="Parol" required><PasswordInput defaultValue="Secret123" /></Field>
              <Field label="Valyuta"><Select defaultValue="AZN"><option>AZN</option><option>USD</option><option>EUR</option></Select></Field>
              <Field label="Şəhər"><Combobox clearable value={city} onChange={setCity} options={[{ value: 'baki', label: 'Bakı' }, { value: 'qebele', label: 'Qəbələ' }, { value: 'seki', label: 'Şəki' }, { value: 'quba', label: 'Quba' }, { value: 'lenkeran', label: 'Lənkəran' }, { value: 'naxcivan', label: 'Naxçıvan' }]} placeholder="Şəhər seçin" /></Field>
              <Field label="Yola düşmə tarixi"><DatePicker value={date} onChange={setDate} min="2026-01-01" /></Field>
              <Field label="Tarix aralığı"><DateRangePicker value={range} onChange={setRange} /></Field>
              <Field label="Səyahətçilər"><TravelerCounter value={pax} onChange={setPax} /></Field>
              <Field label="Axtarış"><SearchInput value={q} onChange={setQ} placeholder="Tur, müştəri və ya kod" /></Field>
            </div>
            <Field label="Qeyd" helper="Müştəri bunu görmür"><Textarea placeholder="Daxili qeyd" /></Field>
            <RadioGroup name="pay" legend="Ödəniş üsulu" value={radio} onChange={setRadio} options={[{ value: 'cash', label: 'Nağd' }, { value: 'bank', label: 'Bank köçürməsi', description: 'IBAN hesabına' }]} />
            <Checkbox label="Şərtlərlə razıyam" description="İstifadə şərtləri və məxfilik siyasəti" defaultChecked />
            <FileDropzone onFiles={(f) => toast.show({ title: `${f.length} fayl seçildi`, tone: 'success' })} hint="JPG, PNG və ya WebP, 10 MB-a qədər" />
          </FormStack>
        </Card>
      </Block>

      <Block id="nav" title="Naviqasiya və status" description="Tab-lar yalnız altından xətt çəkir. Status ikonla və açıq mətnlə verilir, yalnız rənglə yox.">
        <div className="flex flex-col gap-6">
          <Breadcrumbs items={[{ label: 'Rezervasiyalar', to: '/bookings' }, { label: 'AZT-2026-100231' }]} />
          <Tabs label="Rezervasiya bölmələri" value={tab} onChange={setTab} items={[{ value: 'all', label: 'Hamısı', count: 128 }, { value: 'new', label: 'Yeni', count: 6 }, { value: 'confirmed', label: 'Təsdiqlənib', count: 41 }, { value: 'closed', label: 'Bağlanıb' }]} />
          <div className="flex flex-wrap items-center gap-6">
            <StatusText tone="success">Təsdiqlənib</StatusText><StatusText tone="warning">Təsdiq gözləyir</StatusText><StatusText tone="danger">Rədd edilib</StatusText><StatusText tone="info">Yeni</StatusText><StatusText tone="neutral">Qaralama</StatusText>
            <SegmentedControl label="Görünüş" value={view} onChange={setView} options={[{ value: 'grid', icon: <LayoutGrid size={18} />, ariaLabel: 'Kart görünüşü' }, { value: 'list', icon: <List size={18} />, ariaLabel: 'Siyahı görünüşü' }]} />
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <Alert tone="info" title="Rezervasiya sorğusu">Şirkət təsdiqləyənə qədər ödəniş alınmır.</Alert>
            <Alert tone="warning" title="Müddət bitir">Sorğunun təsdiq müddəti 2 saata bitir.</Alert>
            <Alert tone="danger" title="Yadda saxlamaq alınmadı">Bağlantını yoxlayıb yenidən cəhd edin.</Alert>
            <Alert tone="success" title="Elan təsdiqləndi">Tur indi axtarışda görünür.</Alert>
          </div>
        </div>
      </Block>

      <Block id="data" title="Cədvəl" description="Ağ sətirlər, boz başlıq, yalnız üfüqi xətlər. Rəqəmlər sağa düzülür. Sıralama API-nin sort parametri ilə eyni formatdadır.">
        <Toolbar>
          <SearchInput className="w-full sm:w-72" value={q} onChange={setQ} placeholder="Kod və ya müştəri" />
          <Select className="w-44" defaultValue="" aria-label="Status"><option value="">Bütün statuslar</option><option>Yeni</option><option>Təsdiqlənib</option></Select>
          <Button variant="secondary" iconStart={<SlidersHorizontal size={16} />}>Filtrlər</Button>
          <span className="flex-1" />
          <Button iconStart={<Plus size={18} />}>Yeni rezervasiya</Button>
        </Toolbar>
        <DataTable caption="Rezervasiyalar" columns={columns} rows={rows} rowKey={(r) => r.id} sort={sort} onSortChange={setSort} selectable selected={selected} onSelectedChange={setSelected} onRowClick={() => toast.show({ title: 'Sətir açıldı', tone: 'info' })} />
        <Pagination page={page} totalPages={14} total={271} size={20} onPageChange={setPage} />
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <DataTable caption="Yüklənir" columns={columns} rows={[]} loading rowKey={(r) => r.id} skeletonRows={3} />
          <DataTable caption="Nəticə yoxdur" columns={columns} rows={[]} filtered rowKey={(r) => r.id} />
        </div>
      </Block>

      <Block id="cards" title="Kartlar" description="KPI kartı rəqəm və izahdan ibarətdir; dəyişmə sadə rəngli mətn kimi göstərilir.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard label="Satış" value={formatMoney(24850, 'AZN')} caption="son 30 gün" trend={{ value: '12%', direction: 'up' }} />
          <KpiCard label="Rezervasiyalar" value="128" caption="19 təsdiq gözləyir" />
          <KpiCard label="Qalıq borc" value={formatMoney(3120.4, 'AZN')} caption="11 rezervasiya" trend={{ value: '4%', direction: 'up', good: false }} />
          <KpiCard label="Yeni müraciət" value="" caption="yüklənir" loading />
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Card><CardHeader title="Rezervasiya məlumatı" description="Əsas sahələr" action={<Button variant="secondary" size="sm">Redaktə</Button>} />
            <DescriptionList items={[{ label: 'Müştəri', value: 'Aysel Quliyeva' }, { label: 'Xidmət', value: 'Qəbələdə təbiət və dağ mənzərələri' }, { label: 'Tarix', value: formatDate('2026-12-12') }, { label: 'Cəmi', value: <span className="num font-semibold">{formatMoney(468, 'AZN')}</span> }]} /></Card>
          <Card><CardHeader title="Yüklənir" /><div className="flex flex-col gap-3"><Skeleton className="h-4 w-1/2" /><Skeleton className="h-4 w-3/4" /><Skeleton className="h-4 w-2/3" /><div className="flex items-center gap-2 text-sm text-fg-2"><Spinner size={16} label="Yüklənir" /> Məlumat gətirilir</div></div></Card>
        </div>
      </Block>

      <Block id="tour" title="Tur kartı" description="Real foto 4:3 nisbətində. Foto olmayanda neytral boş sahə göstərilir.">
        <div className="mb-4"><SegmentedControl label="Kart düzəni" value={view} onChange={setView} options={[{ value: 'grid', label: 'Kart' }, { value: 'list', label: 'Siyahı' }]} /></div>
        <div className={view === 'grid' ? 'grid gap-6 sm:grid-cols-2 lg:grid-cols-3' : 'flex flex-col gap-4'}>
          <TourCard layout={view} favorite={fav} onToggleFavorite={() => setFav((f) => !f)} tour={{ title: 'Qəbələdə təbiət və dağ mənzərələri', to: '#', location: 'Qəbələ, Azərbaycan', duration: '2 gün / 1 gecə', hotel: 'Qafqaz Riverside', stars: 4, meal: 'Səhər yeməyi', provider: 'Qafqaz Tur', price: 180, oldPrice: 200, currency: 'AZN', unit: 'nəfər başına', discountPercent: 10, nextDeparture: '2026-12-15' }} />
          <TourCard layout={view} tour={{ title: 'İstanbulda şəhər tətili: Boğaz gəzintisi və Ayasofya', to: '#', location: 'İstanbul, Türkiyə', duration: '5 gün / 4 gecə', hotel: 'Sultan Palace', stars: 4, meal: 'Səhər yeməyi', provider: 'Bosfor Tur', price: 497, oldPrice: 540, currency: 'USD', unit: 'nəfər başına', discountPercent: 8, sponsored: true, nextDeparture: '2026-12-20' }} />
          <TourCard layout={view} tour={{ title: 'Naxçıvan: Duzdağ və Əshabi-Kəhf', to: '#', location: 'Naxçıvan, Azərbaycan', duration: '4 gün / 3 gecə', hotel: 'Duzdağ Otel', stars: 4, meal: 'Yarımpansion', provider: 'Şəki Yolları', price: 560, currency: 'AZN', unit: 'nəfər başına', soldOut: true }} />
        </div>
      </Block>

      <Block id="overlays" title="Dialoq, çəkmə panel və bildirişlər" description="400 piksel təsdiq dialoqu, 560 piksel standart dialoq. Fokus dialoq daxilində qalır, ESC bağlayır.">
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => setDlg('standard')}>Standart dialoq</Button>
          <Button variant="danger" onClick={() => setDlg('confirm')}>Təsdiq dialoqu</Button>
          <Button variant="secondary" onClick={() => setDlg('drawer')}>Çəkmə panel</Button>
          <Button variant="secondary" onClick={() => toast.show({ title: 'Dəyişikliklər saxlanıldı', tone: 'success' })}>Uğurlu bildiriş</Button>
          <Button variant="secondary" onClick={() => toast.show({ title: 'Saxlamaq alınmadı', description: 'Bağlantını yoxlayın.', tone: 'danger' })}>Xəta bildirişi</Button>
        </div>
        <Dialog open={dlg === 'standard'} onClose={() => setDlg('none')} title="Müştəri əlavə et" description="Məlumatlar CRM-də saxlanılacaq." footer={<><Button variant="secondary" onClick={() => setDlg('none')}>Ləğv et</Button><Button onClick={() => setDlg('none')}>Əlavə et</Button></>}>
          <FormStack><Field label="Ad və soyad" required><Input /></Field><Field label="Telefon" required><Input inputMode="tel" /></Field></FormStack>
        </Dialog>
        <ConfirmDialog open={dlg === 'confirm'} onClose={() => setDlg('none')} onConfirm={() => setDlg('none')} destructive title="Rezervasiyanı ləğv et" description="Yerlər azad olunacaq və komissiya ləğv ediləcək. Bu əməliyyatı geri qaytarmaq olmur." confirmLabel="Ləğv et" cancelLabel="Geri" />
        <Drawer open={dlg === 'drawer'} onClose={() => setDlg('none')} title="Filtrlər" footer={<><Button variant="tertiary" onClick={() => setDlg('none')}>Sıfırla</Button><Button onClick={() => setDlg('none')}>Nəticələri göstər</Button></>}>
          <FormStack><Field label="Büdcə"><Input placeholder="Maksimum, ₼" inputMode="numeric" /></Field><Checkbox label="Yalnız endirimli turlar" /><Checkbox label="Transfer daxildir" /></FormStack>
        </Drawer>
      </Block>

      <Block id="empty" title="Boş vəziyyətlər" description="Dörd fərqli hal: boş, axtarış nəticəsi yoxdur, icazə yoxdur, sistem xətası.">
        <div className="grid gap-4 md:grid-cols-2">
          <Card padded={false}><EmptyState kind="empty" title="Hələlik rezervasiya yoxdur" description="Yeni rezervasiya gəldikdə burada görünəcək." action={<Button iconStart={<Plus size={18} />}>Rezervasiya yarat</Button>} compact /></Card>
          <Card padded={false}><EmptyState kind="search" compact /></Card>
          <Card padded={false}><EmptyState kind="permission" compact /></Card>
          <Card padded={false}><EmptyState kind="error" compact action={<Button variant="secondary">Yenidən yüklə</Button>} /></Card>
        </div>
      </Block>

      <Block id="art" title="3D illüstrasiyalar" description="Bütün rəsmlər eyni sənət istiqamətindədir və WebP formatında optimallaşdırılıb.">
        <div className="grid grid-cols-3 gap-4 sm:grid-cols-5 md:grid-cols-8">
          {(['category-international', 'category-domestic', 'category-flight', 'category-hotel', 'category-visa', 'category-insurance', 'category-transfer', 'category-car-rental', 'category-excursion', 'category-custom-tour', 'empty-favorites', 'booking-success', 'travel-request', 'auth-travel', 'onboarding-business', 'error-404'] as IllustrationName[]).map((n) => (
            <div key={n} className="flex flex-col items-center gap-2"><Illustration name={n} className="size-20" /><span className="type-caption text-center text-muted">{n.replace(/^[a-z]+-/, '')}</span></div>
          ))}
        </div>
      </Block>
    </div>
  );
}

function ShellDemo() {
  return (
    <AppShell
      brand={<Logo />}
      activePath="/bookings"
      nav={[
        { items: [{ to: '/dashboard', label: 'İdarə paneli', icon: <LayoutDashboard /> }, { to: '/services', label: 'Xidmətlər', icon: <MapPinned /> }, { to: '/bookings', label: 'Rezervasiyalar', icon: <CalendarCheck />, count: 6 }, { to: '/customers', label: 'Müştərilər', icon: <Users /> }, { to: '/leads', label: 'Müraciətlər', icon: <Inbox />, count: 3 }, { to: '/quotations', label: 'Təkliflər', icon: <FileText /> }] },
        { title: 'İdarəetmə', items: [{ to: '/finance', label: 'Maliyyə', icon: <Wallet /> }, { to: '/reports', label: 'Hesabatlar', icon: <BarChart3 /> }, { to: '/employees', label: 'Əməkdaşlar', icon: <UserCog /> }, { to: '/company', label: 'Şirkət', icon: <Building2 /> }, { to: '/settings', label: 'Tənzimləmələr', icon: <Settings /> }] },
      ]}
      topbar={<><Tooltip label="Bildirişlər" side="bottom"><IconButton label="Bildirişlər"><Bell size={20} /></IconButton></Tooltip><Menu label="İstifadəçi menyusu" trigger={<Button variant="tertiary">Qafqaz Tur</Button>} items={[{ label: 'Profil' }, { label: 'Çıxış', destructive: true, separatorBefore: true }]} /></>}
      sidebarFooter={<p className="type-caption text-muted">Qafqaz Tur MMC</p>}
    >
      <PageHeader title="Rezervasiyalar" description="Marketplace və manual mənbələrdən gələn bütün rezervasiyalar." breadcrumbs={[{ label: 'İdarə paneli', to: '/dashboard' }, { label: 'Rezervasiyalar' }]} actions={<><Button variant="secondary" iconStart={<Download size={18} />}>İxrac</Button><Button iconStart={<Plus size={18} />}>Yeni rezervasiya</Button></>} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Satış" value={formatMoney(24850, 'AZN')} caption="son 30 gün" trend={{ value: '12%', direction: 'up' }} /><KpiCard label="Rezervasiyalar" value="128" caption="19 təsdiq gözləyir" /><KpiCard label="Qalıq borc" value={formatMoney(3120.4, 'AZN')} caption="11 rezervasiya" /><KpiCard label="Yeni müraciət" value="8" caption="bu həftə" />
      </div>
      <DataTable caption="Rezervasiyalar" columns={[{ key: 'c', header: 'Kod', cell: (r: Row) => <span className="font-semibold">{r.code}</span> }, { key: 'u', header: 'Müştəri', cell: (r: Row) => r.customer }, { key: 's', header: 'Status', cell: (r: Row) => <StatusText tone={r.tone}>{r.status}</StatusText> }, { key: 't', header: 'Cəmi', align: 'right', cell: (r: Row) => formatMoney(r.total, 'AZN') }]} rows={rows} rowKey={(r) => r.id} />
      <Pagination page={1} totalPages={7} total={128} size={20} onPageChange={() => {}} />
    </AppShell>
  );
}
