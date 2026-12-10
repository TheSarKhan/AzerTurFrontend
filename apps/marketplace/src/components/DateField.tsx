import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import '../styles/date-field.css';

const MONTHS = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'İyun', 'İyul', 'Avqust', 'Sentyabr', 'Oktyabr', 'Noyabr', 'Dekabr'];
const WEEKDAYS = ['Be', 'Ça', 'Ç', 'Ca', 'C', 'Ş', 'B'];
const WIDTH = 296;
const HEIGHT = 344;

const pad = (n: number) => String(n).padStart(2, '0');
/** `month` counts from zero, as in `Date`. */
const iso = (year: number, month: number, day: number) => `${year}-${pad(month + 1)}-${pad(day)}`;
const daysIn = (year: number, month: number) => new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
const written = (value: string) => (value ? value.split('-').reverse().join('.') : '');
const mask = (raw: string) => {
  const n = raw.replace(/\D/g, '').slice(0, 8);
  return [n.slice(0, 2), n.slice(2, 4), n.slice(4)].filter(Boolean).join('.');
};

/** `dd.mm.yyyy` as `yyyy-mm-dd`, or an empty string when it is not a real date between the limits. */
function read(text: string, min: string, max: string): string {
  const [, d, m, y] = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(text) ?? [];
  if (!d || !m || !y || +m < 1 || +m > 12 || +d < 1 || +d > daysIn(+y, +m - 1)) return '';
  const value = `${y}-${m}-${d}`;
  return value >= min && value <= max ? value : '';
}

/** Today in the visitor's own time zone, moved by a number of days. */
export function dayFromToday(offset = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return iso(d.getFullYear(), d.getMonth(), d.getDate());
}

type View = 'days' | 'months' | 'years';

/**
 * A date that can be typed or picked from a calendar. With `birthday`, an empty field opens on the list of years,
 * so a date decades back takes three taps. `onChange` gets an empty value while the typed text is not yet a date.
 */
export function DateField({ value, onChange, min = '1900-01-01', max = '2100-12-31', birthday, button = true, id, label, placeholder = 'gg.aa.iiii' }: {
  value: string; onChange: (value: string, unfinished: boolean) => void; min?: string; max?: string; birthday?: boolean; button?: boolean; id?: string; label?: string; placeholder?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const years = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>('days');
  const [cursor, setCursor] = useState({ year: 2000, month: 0 });
  const [text, setText] = useState(written(value));
  const [seen, setSeen] = useState(value);
  // the value was changed from outside (cleared, reset): show it, but never overwrite what is being typed
  if (value !== seen) {
    setSeen(value);
    if (value !== read(text, min, max)) setText(written(value));
  }

  function show() {
    if (open) return;
    const fallback = birthday ? '2000-01-01' : dayFromToday();
    const base = value || (fallback < min ? min : fallback > max ? max : fallback);
    setCursor({ year: +base.slice(0, 4), month: +base.slice(5, 7) - 1 });
    setView(birthday && !value ? 'years' : 'days');
    setOpen(true);
  }

  function choose(next: string) {
    setText(written(next));
    onChange(next, false);
    setOpen(false);
  }

  // the calendar lives in the top layer, so no dialog or panel can cut it off
  useLayoutEffect(() => {
    const el = pop.current;
    if (!open || !el || !box.current) return;
    el.showPopover?.();
    const place = () => {
      const a = box.current!.getBoundingClientRect();
      const below = a.bottom + 6;
      const above = a.top - HEIGHT - 6;
      const top = below + HEIGHT <= window.innerHeight - 8 ? below : above >= 8 ? above : Math.max(8, window.innerHeight - HEIGHT - 8);
      el.style.top = `${top}px`;
      el.style.left = `${Math.max(8, Math.min(a.left, window.innerWidth - WIDTH - 8))}px`;
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  useLayoutEffect(() => {
    const list = years.current;
    const current = list?.querySelector<HTMLElement>('[data-current]');
    if (list && current) list.scrollTop = current.offsetTop - list.clientHeight / 2 + current.clientHeight / 2;
  }, [open, view]);

  const { year, month } = cursor;
  const first = +min.slice(0, 4);
  const last = +max.slice(0, 4);
  const allYears = Array.from({ length: last - first + 1 }, (_, i) => (birthday ? last - i : first + i));
  const lead = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
  const move = (by: number) => {
    const d = new Date(Date.UTC(year, month + by, 1));
    setCursor({ year: d.getUTCFullYear(), month: d.getUTCMonth() });
  };
  const today = dayFromToday();
  // on a phone the calendar is easier than the keyboard that would cover it
  const touch = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;

  return (
    <div
      ref={box}
      className="df"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          e.preventDefault(); // closes the calendar, not a dialog around it
          e.stopPropagation();
          setOpen(false);
        } else if (e.key === 'Tab') setOpen(false);
      }}
    >
      <input
        id={id}
        aria-label={label}
        className={button ? 'df-with-button' : ''}
        inputMode={touch ? 'none' : 'numeric'}
        autoComplete={birthday ? 'bday' : 'off'}
        placeholder={placeholder}
        value={text}
        onClick={show}
        onChange={(e) => {
          const next = mask(e.target.value);
          const date = read(next, min, max);
          setText(next);
          onChange(date, !!next && !date);
          if (date) setCursor({ year: +date.slice(0, 4), month: +date.slice(5, 7) - 1 });
          if (date) setView('days');
        }}
      />
      {button && (
        <button type="button" className="df-open" aria-label="Təqvimi aç" aria-expanded={open} onClick={() => (open ? setOpen(false) : show())}>
          <CalendarDays size={18} aria-hidden="true" />
        </button>
      )}
      {open && (
        <div ref={pop} className="df-pop" popover="manual" role="group" aria-label="Təqvim" onClick={(e) => e.preventDefault()}>
          <div className="df-head">
            {view === 'days' && (
              <>
                <button type="button" className="df-arrow" aria-label="Əvvəlki ay" disabled={iso(year, month, 1) <= min} onClick={() => move(-1)}><ChevronLeft size={18} /></button>
                <div>
                  <button type="button" className="df-title" onClick={() => setView('months')}>{MONTHS[month]}<ChevronDown size={15} /></button>
                  <button type="button" className="df-title" onClick={() => setView('years')}>{year}<ChevronDown size={15} /></button>
                </div>
                <button type="button" className="df-arrow" aria-label="Növbəti ay" disabled={iso(year, month, daysIn(year, month)) >= max} onClick={() => move(1)}><ChevronRight size={18} /></button>
              </>
            )}
            {view === 'months' && <div><button type="button" className="df-title" onClick={() => setView('years')}>{year}<ChevronDown size={15} /></button></div>}
            {view === 'years' && <div><strong>İli seç</strong></div>}
          </div>

          {view === 'years' && (
            <div ref={years} className="df-years">
              {allYears.map((y) => (
                <button
                  key={y}
                  type="button"
                  className={value && y === +value.slice(0, 4) ? 'picked' : ''}
                  data-current={y === year || undefined}
                  onClick={() => {
                    setCursor({ year: y, month });
                    setView('months');
                  }}
                >
                  {y}
                </button>
              ))}
            </div>
          )}

          {view === 'months' && (
            <div className="df-months">
              {MONTHS.map((name, m) => (
                <button
                  key={name}
                  type="button"
                  className={value.startsWith(`${year}-${pad(m + 1)}`) ? 'picked' : ''}
                  disabled={iso(year, m, daysIn(year, m)) < min || iso(year, m, 1) > max}
                  onClick={() => {
                    setCursor({ year, month: m });
                    setView('days');
                  }}
                >
                  {name}
                </button>
              ))}
            </div>
          )}

          {view === 'days' && (
            <div className="df-days">
              {WEEKDAYS.map((d) => <b key={d}>{d}</b>)}
              {Array.from({ length: lead }, (_, i) => <i key={`empty${i}`} />)}
              {Array.from({ length: daysIn(year, month) }, (_, i) => {
                const day = iso(year, month, i + 1);
                return (
                  <button
                    key={day}
                    type="button"
                    className={(day === value ? 'picked ' : '') + (day === today ? 'today' : '')}
                    aria-label={`${i + 1} ${MONTHS[month]} ${year}`}
                    aria-pressed={day === value}
                    disabled={day < min || day > max}
                    onClick={() => choose(day)}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
          )}

          {value && <button type="button" className="df-clear" onClick={() => choose('')}>Təmizlə</button>}
        </div>
      )}
    </div>
  );
}
