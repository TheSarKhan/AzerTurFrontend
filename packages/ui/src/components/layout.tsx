import { ChevronDown, Menu as MenuIcon, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useEffect, useState, type MouseEvent, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { useMediaQuery } from '../lib/hooks';
import { IconButton } from './button';
import { Breadcrumbs, type Crumb } from './navigation';
import { Drawer, Tooltip } from './overlay';
import { useLink } from './provider';

// ---------------- page scaffolding ----------------
export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('mx-auto w-full max-w-[1440px] px-4 sm:px-6 md:px-8', className)}>{children}</div>;
}

/** Marketplace section rhythm: 64px on phones, 80px on desktop. */
export function Section({ children, className, tone = 'white', id }: { children: ReactNode; className?: string; tone?: 'white' | 'alt'; id?: string }) {
  return (
    <section id={id} className={cn('py-12 md:py-20', tone === 'alt' ? 'bg-page-alt' : 'bg-white', className)}>
      {children}
    </section>
  );
}

/** Breadcrumb, title and the one dominant action of a panel page. */
export function PageHeader({ title, description, breadcrumbs, actions, className }: { title: string; description?: string; breadcrumbs?: Crumb[]; actions?: ReactNode; className?: string }) {
  return (
    <header className={cn('mb-6', className)}>
      {breadcrumbs && <Breadcrumbs items={breadcrumbs} className="mb-3" />}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="type-p-title text-fg">{title}</h1>
          {description && <p className="type-p-body mt-1 max-w-2xl text-fg-2">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
      </div>
    </header>
  );
}

// ---------------- app shell (Business and Admin) ----------------
export interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  /** Functional count (for example new requests). Plain number, no badge. */
  count?: number;
  /** Match only the exact path, not nested ones. */
  end?: boolean;
  /** Sub-pages shown underneath when the item is opened. The item itself stays a link to `to`. */
  children?: NavItem[];
}
export interface NavGroup {
  title?: string;
  items: NavItem[];
}

function isActive(item: NavItem, path: string) {
  return item.end ? path === item.to : path === item.to || path.startsWith(`${item.to}/`);
}

const itemClass = (active: boolean, collapsed: boolean, sub = false) =>
  cn('flex items-center gap-3 rounded-item text-sm font-semibold transition-colors', sub ? 'h-9 px-3' : 'h-10 px-3', collapsed && 'justify-center px-0', active ? 'bg-selected text-primary' : 'text-fg-2 hover:bg-page-alt hover:text-fg');

function NavEntry({ item, activePath, collapsed, onNavigate }: { item: NavItem; activePath: string; collapsed: boolean; onNavigate?: () => void }) {
  const Link = useLink();
  const kids = item.children;
  const active = isActive(item, activePath);
  const [open, setOpen] = useState(active);
  // landing inside the group by any route (a bookmark, a notification) opens it; leaving it folds it again
  useEffect(() => {
    setOpen(active);
  }, [active]);

  const icon = (
    <span className="flex size-5 shrink-0 items-center justify-center [&>svg]:size-5" aria-hidden="true">
      {item.icon}
    </span>
  );

  if (!kids?.length || collapsed) {
    const link = (
      <Link to={item.to} aria-current={active && !kids ? 'page' : undefined} onClick={onNavigate} aria-label={collapsed ? item.label : undefined} className={itemClass(active, collapsed)}>
        {icon}
        {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
        {!collapsed && item.count ? <span className="num text-xs font-semibold text-primary">{item.count > 99 ? '99+' : item.count}</span> : null}
      </Link>
    );
    return collapsed ? (
      <Tooltip label={item.label} side="right">
        {link}
      </Tooltip>
    ) : (
      <div>{link}</div>
    );
  }

  const panelId = `nav-${item.to.replace(/\W+/g, '-')}`;
  const expanded = open;
  return (
    <div>
      <Link
        to={item.to}
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={(e: MouseEvent) => {
          // inside the group the row only folds it; from outside it opens the group and goes to its first page
          if (active) {
            e.preventDefault();
            setOpen((o) => !o);
          } else {
            setOpen(true);
            onNavigate?.();
          }
        }}
        className={itemClass(active, false)}
      >
        {icon}
        <span className="flex-1 truncate">{item.label}</span>
        <ChevronDown size={16} aria-hidden="true" className={cn('shrink-0 transition-transform', expanded ? 'rotate-180' : '')} />
      </Link>
      {expanded && (
        <ul id={panelId} className="ml-[22px] mt-0.5 flex flex-col gap-0.5 border-l border-line pl-2">
          {kids.map((k) => {
            const ka = isActive(k, activePath);
            return (
              <li key={k.to}>
                <Link to={k.to} aria-current={ka ? 'page' : undefined} onClick={onNavigate} className={itemClass(ka, false, true)}>
                  <span className="flex size-4 shrink-0 items-center justify-center [&>svg]:size-4" aria-hidden="true">
                    {k.icon}
                  </span>
                  <span className="flex-1 truncate">{k.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function NavList({ groups, activePath, collapsed, onNavigate }: { groups: NavGroup[]; activePath: string; collapsed: boolean; onNavigate?: () => void }) {
  return (
    <nav aria-label="Əsas naviqasiya" className="flex flex-col gap-4 px-3 py-4">
      {groups.map((g, gi) => (
        <div key={gi} className="flex flex-col gap-0.5">
          {g.title && !collapsed && <p className="px-3 pb-1 text-xs font-semibold text-muted">{g.title}</p>}
          {g.items.map((item) => (
            <NavEntry key={item.to} item={item} activePath={activePath} collapsed={collapsed} onNavigate={onNavigate} />
          ))}
        </div>
      ))}
    </nav>
  );
}

const COLLAPSE_KEY = 'aztrip.sidebar.collapsed';
function readCollapsed() {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * White sidebar (248px, 72px collapsed), 64px white topbar, cool grey content area.
 * Below 1024px the sidebar becomes a drawer opened from the topbar.
 */
export function AppShell({ brand, nav, activePath, topbar, sidebarFooter, children }: { brand: ReactNode; nav: NavGroup[]; activePath: string; topbar?: ReactNode; sidebarFooter?: ReactNode; children: ReactNode }) {
  const wide = useMediaQuery('(min-width: 1024px)');
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0');
    } catch {
      /* private mode: preference simply is not remembered */
    }
  }, [collapsed]);
  useEffect(() => setOpen(false), [activePath]);

  return (
    <div className="min-h-dvh bg-page-alt">
      <a href="#content" className="sr-only z-[200] rounded-item bg-white px-4 py-2 font-semibold text-primary focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Məzmuna keç
      </a>
      {wide && (
        <aside className={cn('fixed inset-y-0 left-0 z-30 flex flex-col border-r border-line bg-white transition-[width] duration-200', collapsed ? 'w-[72px]' : 'w-[248px]')}>
          <div className={cn('flex h-16 shrink-0 items-center border-b border-line', collapsed ? 'justify-center' : 'px-5')}>{collapsed ? <span className="[&_span:last-child]:hidden">{brand}</span> : brand}</div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <NavList groups={nav} activePath={activePath} collapsed={collapsed} />
          </div>
          <div className={cn('shrink-0 border-t border-line p-3', collapsed && 'flex justify-center')}>
            {!collapsed && sidebarFooter}
            <IconButton label={collapsed ? 'Yan paneli aç' : 'Yan paneli yığ'} onClick={() => setCollapsed((c) => !c)} className={cn(!collapsed && 'mt-2')}>
              {collapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
            </IconButton>
          </div>
        </aside>
      )}
      {!wide && (
        <Drawer open={open} onClose={() => setOpen(false)} title="Menyu" side="left" width={280}>
          <div className="-mx-5 -my-5">
            <NavList groups={nav} activePath={activePath} collapsed={false} onNavigate={() => setOpen(false)} />
            {sidebarFooter && <div className="border-t border-line p-4">{sidebarFooter}</div>}
          </div>
        </Drawer>
      )}
      <div className={cn('transition-[padding] duration-200', wide && (collapsed ? 'pl-[72px]' : 'pl-[248px]'))}>
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-white px-4 md:px-8">
          {!wide && (
            <IconButton label="Menyunu aç" onClick={() => setOpen(true)} className="-ml-2">
              <MenuIcon size={22} />
            </IconButton>
          )}
          {!wide && <span className="shrink-0">{brand}</span>}
          <div className="flex min-w-0 flex-1 items-center justify-end gap-2">{topbar}</div>
        </header>
        <main id="content" className="mx-auto w-full max-w-[1600px] p-4 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
