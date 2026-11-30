# AzTrip Frontend

npm workspaces; React 19, Vite, Tailwind CSS v4, TypeScript. Üç tətbiq (marketplace, business, admin) eyni UI paketini istifadə edəcək.

```
packages/ui        @aztrip/ui   dizayn tokenləri (theme.css) və ortaq komponentlər
packages/api       @aztrip/api  tipli API klienti (token yenilənməsi, xəta modeli)
apps/business      Business paneli (şirkət tərəfi)
apps/gallery       komponent kitabxanası (hər komponentin canlı nümunəsi)
scripts/           illüstrasiya optimallaşdırması, layout yoxlaması
```

```sh
npm install
npm run dev:gallery        # http://localhost:5170
npm -w @aztrip/business run dev   # http://localhost:5174, /api sorğuları localhost:8080 backend-ə yönlənir (VITE_API_PROXY ilə dəyişir)
npm run typecheck
npm run build
node scripts/check-layout.mjs http://localhost:5170/   # 390 / 768 / 1440 piksel, üfüqi overflow yoxlaması
```

## UI paketi

- **Tokenlər:** `packages/ui/src/theme.css` Design System-dəki rəngləri, radiusları (10/12 px), kölgələri və tipoqrafiya rollarını Tailwind `@theme`-ə çevirir. Standart Tailwind rəngləri söndürülüb, yalnız AzTrip palitrası mövcuddur. Qradiyent və tünd rejim yoxdur.
- **Tətbiqdə istifadə:** `@import 'tailwindcss'; @import '@aztrip/ui/theme.css'; @source '<yol>/packages/ui/src';` və `<UiProvider link={RouterLink}>` ilə router linki verilir.
- **Komponentlər:** Button, IconButton, ButtonLink, Field, Input, PasswordInput, SearchInput, Textarea, Select, Combobox, Checkbox, RadioGroup, DatePicker, DateRangePicker, TravelerCounter, FileDropzone, Dialog, ConfirmDialog, Drawer, Popover, Menu, Tooltip, Toast, Alert, StatusText, Spinner, Skeleton, Tabs (altından xətt), SegmentedControl, Breadcrumbs, Pagination (API zərfi ilə eyni sahələr), DataTable (API `sort` formatı), Card, KpiCard, DescriptionList, EmptyState (boş, axtarış, icazə, xəta), TourCard, AppShell, PageHeader, Container, Section, Logo, Illustration.
- **Əlçatanlıq:** native `<dialog>` (fokus tələsi, ESC), klaviatura naviqasiyası (tab, menyu, kombobox, təqvim), görünən fokus, `aria-*` bağlantıları, `prefers-reduced-motion`, toxunma hədəfləri mobil üçün 44 px.
- **Format:** `formatMoney` (`1 234,50 ₼`), `formatDate` (`12 dekabr 2026`), `formatDuration` brauzer yerli parametrindən asılı deyil.
- **İllüstrasiyalar:** 3D PNG masterlər `scripts/optimize-illustrations.mjs` ilə WebP-yə çevrilir (45 MB → 1 MB). Logo müvəqqətidir, yekun logo təsdiq olunana qədər `Logo` komponenti əvəz edilə bilər.
