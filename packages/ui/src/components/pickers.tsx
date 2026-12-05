import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Minus, Plus, Users, X } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { cn } from '../lib/cn';
import { MONTHS, WEEKDAYS_SHORT, formatDate, formatDateRange, parseIsoDate, plural, toIsoDate } from '../lib/format';
import { useIsMobile } from '../lib/hooks';
import { Button, IconButton } from './button';
import { useFieldState } from './form';
import { Popover } from './overlay';

// ---------------- calendar ----------------
interface CalendarProps {
  month: Date;
  onMonthChange: (d: Date) => void;
  value?: string | null;
  range?: { from?: string | null; to?: string | null };
  hover?: string | null;
  onHover?: (iso: string | null) => void;
  min?: string;
  max?: string;
  onPick: (iso: string) => void;
  showPrev?: boolean;
  showNext?: boolean;
  /** First and last selectable year: replaces the month title with month and year selects (birth dates). */
  years?: [number, number];
}

const startOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
const addMonths = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth() + n, 1);

function Calendar({ month, onMonthChange, value, range, hover, onHover, min, max, onPick, showPrev = true, showNext = true, years }: CalendarProps) {
  const grid = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  // inside a dialog the calendar can open below the fold: scroll just enough to show all of it
  useEffect(() => {
    const frame = requestAnimationFrame(() => root.current?.scrollIntoView({ block: 'nearest' }));
    return () => cancelAnimationFrame(frame);
  }, []);
  const today = toIsoDate(new Date());
  const first = startOfMonth(month);
  const lead = (first.getDay() + 6) % 7;
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => toIsoDate(new Date(month.getFullYear(), month.getMonth(), i + 1)))];
  const from = range?.from ?? null;
  const to = range?.to ?? (from && hover && hover > from ? hover : null);
  const focusable = value && value.slice(0, 7) === toIsoDate(first).slice(0, 7) ? value : today.slice(0, 7) === toIsoDate(first).slice(0, 7) ? today : toIsoDate(first);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const t = (e.target as HTMLElement).dataset.iso;
    if (!t) return;
    const d = parseIsoDate(t)!;
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (step === undefined) {
      if (e.key === 'PageDown' || e.key === 'PageUp') {
        e.preventDefault();
        onMonthChange(addMonths(month, e.key === 'PageDown' ? 1 : -1));
      }
      return;
    }
    e.preventDefault();
    const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + step);
    if (next.getMonth() !== month.getMonth()) onMonthChange(startOfMonth(next));
    window.setTimeout(() => grid.current?.querySelector<HTMLElement>(`[data-iso="${toIsoDate(next)}"]`)?.focus(), 0);
  };

  return (
    <div ref={root} className="w-[280px] scroll-mb-4">
      <div className="mb-2 flex items-center justify-between">
        {showPrev ? (
          <IconButton label="Əvvəlki ay" onClick={() => onMonthChange(addMonths(month, -1))}>
            <ChevronLeft size={18} />
          </IconButton>
        ) : (
          <span className="size-10" />
        )}
        {years ? (
          <span className="flex items-center gap-1.5">
            <select aria-label="Ay" value={month.getMonth()} onChange={(e) => onMonthChange(new Date(month.getFullYear(), Number(e.target.value), 1))} className="h-9 rounded-item border border-line-input bg-white px-1.5 text-sm font-semibold text-fg">
              {MONTHS.map((m, i) => (
                <option key={m} value={i}>
                  {m}
                </option>
              ))}
            </select>
            <select aria-label="İl" value={month.getFullYear()} onChange={(e) => onMonthChange(new Date(Number(e.target.value), month.getMonth(), 1))} className="num h-9 rounded-item border border-line-input bg-white px-1.5 text-sm font-semibold text-fg">
              {Array.from({ length: years[1] - years[0] + 1 }, (_, i) => years[1] - i).map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </span>
        ) : (
          <p className="type-p-card text-fg" aria-live="polite">
            {MONTHS[month.getMonth()]} {month.getFullYear()}
          </p>
        )}
        {showNext ? (
          <IconButton label="Növbəti ay" onClick={() => onMonthChange(addMonths(month, 1))}>
            <ChevronRight size={18} />
          </IconButton>
        ) : (
          <span className="size-10" />
        )}
      </div>
      <div className="grid grid-cols-7 text-center">
        {WEEKDAYS_SHORT.map((w) => (
          <span key={w} className="type-caption py-1 text-muted">
            {w}
          </span>
        ))}
      </div>
      <div ref={grid} role="grid" aria-label={`${MONTHS[month.getMonth()]} ${month.getFullYear()}`} onKeyDown={onKey} className="grid grid-cols-7">
        {cells.map((iso, i) => {
          if (!iso) return <span key={`b${i}`} />;
          const disabled = Boolean((min && iso < min) || (max && iso > max));
          const selected = iso === value || iso === from || iso === range?.to;
          const inRange = from && to && iso > from && iso < to;
          return (
            <button
              key={iso}
              type="button"
              role="gridcell"
              data-iso={iso}
              disabled={disabled}
              tabIndex={iso === focusable ? 0 : -1}
              aria-selected={selected}
              aria-label={formatDate(iso)}
              aria-current={iso === today ? 'date' : undefined}
              onClick={() => onPick(iso)}
              onMouseEnter={() => onHover?.(iso)}
              onMouseLeave={() => onHover?.(null)}
              className={cn(
                'num mx-auto my-0.5 flex size-10 items-center justify-center rounded-item text-sm font-medium transition-colors',
                selected ? 'bg-primary text-white' : inRange ? 'rounded-none bg-selected text-primary' : 'text-fg hover:bg-page-alt',
                iso === today && !selected && 'border border-line-input',
                disabled && 'pointer-events-none text-line-input line-through',
              )}
            >
              {Number(iso.slice(8))}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const pickerButton =
  'flex h-11 w-full items-center gap-2 rounded-control border bg-white px-3 text-left text-base transition-colors hover:border-fg-2 disabled:cursor-not-allowed disabled:bg-page-alt';

// ---------------- single date ----------------
export function DatePicker({ value, onChange, min, max, placeholder = 'Tarix seçin', disabled, clearable = true, label = 'Tarix', yearPicker }: { value: string | null; onChange: (iso: string | null) => void; min?: string; max?: string; placeholder?: string; disabled?: boolean; clearable?: boolean; label?: string; yearPicker?: boolean }) {
  const f = useFieldState();
  // open on the chosen date; without one, on today or on the latest allowed day when today is not selectable
  const [month, setMonth] = useState(() => startOfMonth(parseIsoDate(value ?? (max && max < toIsoDate(new Date()) ? max : '')) ?? new Date()));
  const years: [number, number] | undefined = yearPicker ? [min ? Number(min.slice(0, 4)) : new Date().getFullYear() - 120, max ? Number(max.slice(0, 4)) : new Date().getFullYear()] : undefined;
  return (
    <div className="relative">
      <Popover
        title={label}
        trigger={(t) => (
          <button ref={t.ref} type="button" id={f.id} disabled={disabled} aria-haspopup={t['aria-haspopup']} aria-expanded={t['aria-expanded']} aria-invalid={f.invalid || undefined} aria-describedby={f.describedBy} onClick={t.toggle} className={cn(pickerButton, f.invalid ? 'border-danger' : 'border-line-input', clearable && value && 'pr-10')}>
            <CalendarDays size={18} className="shrink-0 text-muted" aria-hidden="true" />
            <span className={cn('truncate', !value && 'text-muted')}>{value ? formatDate(value) : placeholder}</span>
          </button>
        )}
      >
        {(close) => (
          <Calendar month={month} onMonthChange={setMonth} value={value} min={min} max={max} years={years} onPick={(iso) => { onChange(iso); close(); }} />
        )}
      </Popover>
      {clearable && value && !disabled && (
        <button type="button" onClick={() => onChange(null)} aria-label="Tarixi təmizlə" className="absolute inset-y-0 right-1 my-auto flex size-9 items-center justify-center rounded-item text-muted hover:text-fg">
          <X size={16} />
        </button>
      )}
    </div>
  );
}

// ---------------- date range ----------------
export interface DateRange {
  from: string | null;
  to: string | null;
}

export function DateRangePicker({ value, onChange, min, max, placeholder = 'Tarixlər', label = 'Tarix aralığı', onApply }: { value: DateRange; onChange: (r: DateRange) => void; min?: string; max?: string; placeholder?: string; label?: string; onApply?: (r: DateRange) => void }) {
  const f = useFieldState();
  const mobile = useIsMobile();
  const [month, setMonth] = useState(() => startOfMonth(value.from ? (parseIsoDate(value.from) ?? new Date()) : new Date()));
  const [hover, setHover] = useState<string | null>(null);
  const pick = (iso: string, close: () => void) => {
    if (!value.from || value.to) {
      onChange({ from: iso, to: null });
      return;
    }
    const range = iso < value.from ? { from: iso, to: value.from } : { from: value.from, to: iso };
    onChange(range);
    onApply?.(range);
    close();
  };
  const text = value.from ? formatDateRange(value.from, value.to) : placeholder;
  return (
    <Popover
      title={label}
      panelClassName="p-4"
      trigger={(t) => (
        <button ref={t.ref} type="button" id={f.id} aria-haspopup={t['aria-haspopup']} aria-expanded={t['aria-expanded']} aria-invalid={f.invalid || undefined} aria-describedby={f.describedBy} onClick={t.toggle} className={cn(pickerButton, f.invalid ? 'border-danger' : 'border-line-input')}>
          <CalendarDays size={18} className="shrink-0 text-muted" aria-hidden="true" />
          <span className={cn('truncate', !value.from && 'text-muted')}>{text}</span>
        </button>
      )}
    >
      {(close) => (
        <div>
          <div className="flex gap-6">
            <Calendar month={month} onMonthChange={setMonth} range={value} hover={hover} onHover={setHover} min={min} max={max} onPick={(iso) => pick(iso, close)} showNext={mobile} />
            {!mobile && <Calendar month={addMonths(month, 1)} onMonthChange={(d) => setMonth(addMonths(d, -1))} range={value} hover={hover} onHover={setHover} min={min} max={max} onPick={(iso) => pick(iso, close)} showPrev={false} />}
          </div>
          <div className="mt-3 flex justify-between border-t border-line pt-3">
            <Button variant="tertiary" size="sm" onClick={() => onChange({ from: null, to: null })}>
              Təmizlə
            </Button>
            <Button size="sm" onClick={close} disabled={!value.from}>
              Tətbiq et
            </Button>
          </div>
        </div>
      )}
    </Popover>
  );
}

// ---------------- travellers ----------------
export interface Travelers {
  adults: number;
  children: number;
  infants: number;
}

function Stepper({ label, hint, value, min, max, onChange }: { label: string; hint?: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-6 py-2">
      <div>
        <p id={id} className="type-label text-fg">
          {label}
        </p>
        {hint && <p className="type-caption text-muted">{hint}</p>}
      </div>
      <div className="flex items-center gap-1" role="group" aria-labelledby={id}>
        <IconButton label={`${label}: azalt`} variant="bordered" disabled={value <= min} onClick={() => onChange(value - 1)}>
          <Minus size={16} />
        </IconButton>
        <span className="num w-8 text-center text-base font-semibold" aria-live="polite">
          {value}
        </span>
        <IconButton label={`${label}: artır`} variant="bordered" disabled={value >= max} onClick={() => onChange(value + 1)}>
          <Plus size={16} />
        </IconButton>
      </div>
    </div>
  );
}

export function travelersSummary(t: Travelers): string {
  const parts = [`${t.adults} ${plural(t.adults, 'böyük')}`];
  if (t.children) parts.push(`${t.children} uşaq`);
  if (t.infants) parts.push(`${t.infants} körpə`);
  return parts.join(', ');
}

export function TravelerCounter({ value, onChange, max = 9 }: { value: Travelers; onChange: (t: Travelers) => void; max?: number }) {
  const f = useFieldState();
  return (
    <Popover
      title="Səyahətçilər"
      panelClassName="w-72"
      trigger={(t) => (
        <button ref={t.ref} type="button" id={f.id} aria-haspopup={t['aria-haspopup']} aria-expanded={t['aria-expanded']} onClick={t.toggle} className={cn(pickerButton, 'border-line-input')}>
          <Users size={18} className="shrink-0 text-muted" aria-hidden="true" />
          <span className="flex-1 truncate">{travelersSummary(value)}</span>
          <ChevronDown size={18} className="shrink-0 text-muted" aria-hidden="true" />
        </button>
      )}
    >
      {(close) => (
        <div>
          <Stepper label="Böyük" hint="12 yaş və yuxarı" value={value.adults} min={1} max={max} onChange={(adults) => onChange({ ...value, adults })} />
          <Stepper label="Uşaq" hint="2–11 yaş" value={value.children} min={0} max={max} onChange={(children) => onChange({ ...value, children })} />
          <Stepper label="Körpə" hint="2 yaşa qədər" value={value.infants} min={0} max={Math.min(max, value.adults)} onChange={(infants) => onChange({ ...value, infants })} />
          <Button className="mt-3" fullWidth onClick={close}>
            Hazırdır
          </Button>
        </div>
      )}
    </Popover>
  );
}

// ---------------- searchable select ----------------
export interface ComboOption {
  value: string;
  label: string;
  description?: string;
}

export function Combobox({ options, value, onChange, placeholder = 'Seçin', searchPlaceholder = 'Axtarın', emptyText = 'Nəticə tapılmadı', loading, onSearch, clearable, disabled, className, onCreate, createLabel }: {
  options: ComboOption[]; value: string | null; onChange: (value: string | null) => void; placeholder?: string; searchPlaceholder?: string; emptyText?: string; loading?: boolean; onSearch?: (q: string) => void; clearable?: boolean; disabled?: boolean; className?: string;
  /** Adds an "add new" row that stays visible under the results; it receives what was typed. */
  onCreate?: (query: string) => void; createLabel?: (query: string) => string;
}) {
  const f = useFieldState();
  const listId = useId();
  const wrap = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const selected = options.find((o) => o.value === value);
  const shown = useMemo(() => {
    if (onSearch || !query.trim()) return options;
    const q = query.trim().toLocaleLowerCase('az');
    return options.filter((o) => o.label.toLocaleLowerCase('az').includes(q));
  }, [options, query, onSearch]);

  useEffect(() => {
    const on = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', on);
    return () => document.removeEventListener('pointerdown', on);
  }, []);
  useEffect(() => setActive(0), [query, open]);

  const commit = (o: ComboOption) => {
    onChange(o.value);
    setOpen(false);
    setQuery('');
  };
  const create = () => {
    const typed = query.trim();
    setOpen(false);
    setQuery('');
    onSearch?.('');
    onCreate?.(typed);
  };
  // the "add new" row is the last position of keyboard navigation
  const last = onCreate ? shown.length : shown.length - 1;
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, last));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Enter' && open && shown[active]) {
      e.preventDefault();
      commit(shown[active]);
    } else if (e.key === 'Enter' && open && onCreate && active === shown.length && !loading) {
      e.preventDefault();
      create();
    } else if (e.key === 'Escape') setOpen(false);
  };

  return (
    <div ref={wrap} className={cn('relative', className)}>
      <input
        id={f.id}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && (shown[active] || (onCreate && active === shown.length)) ? `${listId}-${active}` : undefined}
        aria-invalid={f.invalid || undefined}
        aria-describedby={f.describedBy}
        disabled={disabled}
        autoComplete="off"
        value={open ? query : (selected?.label ?? '')}
        placeholder={open ? searchPlaceholder : placeholder}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          onSearch?.(e.target.value);
        }}
        onKeyDown={onKey}
        className={cn('h-11 w-full rounded-control border bg-white px-3 pr-16 text-base text-fg placeholder:text-muted hover:border-fg-2 disabled:bg-page-alt', f.invalid ? 'border-danger' : 'border-line-input')}
      />
      <div className="absolute inset-y-0 right-1 flex items-center">
        {clearable && value && !disabled && (
          <button type="button" aria-label="Seçimi təmizlə" onClick={() => onChange(null)} className="flex size-9 items-center justify-center rounded-item text-muted hover:text-fg">
            <X size={16} />
          </button>
        )}
        <ChevronDown size={18} className="mr-2 text-muted" aria-hidden="true" />
      </div>
      {open && (
        <ul id={listId} role="listbox" className="absolute z-40 mt-1 max-h-64 w-full overflow-auto rounded-card border border-line bg-white p-1.5 shadow-overlay">
          {loading && <li className="px-3 py-2 text-sm text-muted">Yüklənir…</li>}
          {!loading && shown.length === 0 && <li className="px-3 py-2 text-sm text-muted">{emptyText}</li>}
          {shown.map((o, i) => (
            <li
              key={o.value}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={o.value === value}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => commit(o)}
              onMouseEnter={() => setActive(i)}
              className={cn('cursor-pointer rounded-item px-3 py-2 text-sm', i === active && 'bg-page-alt', o.value === value && 'font-semibold text-primary')}
            >
              <span className="block">{o.label}</span>
              {o.description && <span className="type-caption block text-muted">{o.description}</span>}
            </li>
          ))}
          {onCreate && (
            <li
              id={`${listId}-${shown.length}`}
              role="option"
              aria-selected={false}
              onPointerDown={(e) => e.preventDefault()}
              onClick={create}
              onMouseEnter={() => setActive(shown.length)}
              className={cn('sticky -bottom-1.5 -mx-1.5 -mb-1.5 mt-1 cursor-pointer border-t border-line px-4 py-3 text-sm font-semibold text-primary', active === shown.length ? 'bg-selected' : 'bg-white')}
            >
              + {createLabel ? createLabel(query.trim()) : 'Yeni əlavə et'}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
