import { Check, Minus, Plus, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { cn } from '@aztrip/ui';

// ---------------- dates and duration ----------------
export function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function diffDays(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** "3 gün / 2 gecə"; a one-day trip has no nights. */
export function durationText(days: number | null): string | null {
  if (!days) return null;
  return days === 1 ? '1 gün' : `${days} gün / ${days - 1} gecə`;
}

/** Days of an option loaded from the server: dates win, else the number in a text such as "3 gün / 2 gecə". */
export function daysOf(start: string | null, end: string | null, duration: string | null): number | null {
  if (start && end && end >= start) return diffDays(start, end) + 1;
  const m = /(\d+)\s*gün/i.exec(duration ?? '');
  return m ? Number(m[1]) : null;
}

const QUICK_DAYS = [1, 2, 3, 5, 7, 10];
const MAX_DAYS = 90;

/** Pick the length of the trip with one click, or step it. The end date follows from start + days, so they can never disagree. */
export function DurationPicker({ days, onChange, endLabel }: { days: number | null; onChange: (d: number | null) => void; endLabel?: string | null }) {
  const set = (d: number) => onChange(Math.min(MAX_DAYS, Math.max(1, d)));
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Müddət, gün" className="flex flex-wrap gap-1.5">
          {QUICK_DAYS.map((d) => (
            <button key={d} type="button" aria-pressed={days === d} onClick={() => (days === d ? onChange(null) : set(d))}
              className={cn('num h-10 min-w-10 rounded-control border px-3 text-sm font-semibold transition-colors', days === d ? 'border-primary bg-[#FFEDD5] text-primary' : 'border-line-input bg-white text-fg-2 hover:bg-page-alt')}>
              {d}
            </button>
          ))}
        </div>
        <div className="flex items-center rounded-control border border-line-input bg-white">
          <button type="button" aria-label="Bir gün azalt" disabled={!days || days <= 1} onClick={() => set((days ?? 2) - 1)} className="flex size-10 items-center justify-center text-fg-2 hover:bg-page-alt disabled:opacity-40"><Minus size={16} /></button>
          <span className="num min-w-14 text-center text-sm font-semibold text-fg" aria-live="polite">{days ? `${days} gün` : 'Gün'}</span>
          <button type="button" aria-label="Bir gün artır" disabled={days !== null && days >= MAX_DAYS} onClick={() => set((days ?? 0) + 1)} className="flex size-10 items-center justify-center text-fg-2 hover:bg-page-alt disabled:opacity-40"><Plus size={16} /></button>
        </div>
      </div>
      <p className="type-caption mt-1.5 text-muted">{days ? `${durationText(days)}${endLabel ? ` · bitmə: ${endLabel}` : ''}` : 'Gün sayını seçin. Müddət göstərmək məcburi deyil.'}</p>
    </div>
  );
}

// ---------------- inclusions ----------------
export const PRESET_INCLUSIONS = ['Otel', 'Səhər yeməyi', 'Aviabilet', 'Transfer', 'Bələdçi', 'Ekskursiyalar', 'Giriş biletləri', 'Sığorta', 'Viza dəstəyi'];

const chip = 'inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors';

/** Tick what is included; "+" adds anything else. Typing is only for the odd extra item. */
export function InclusionPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const has = (x: string) => value.some((v) => v.toLowerCase() === x.toLowerCase());
  const toggle = (x: string) => onChange(has(x) ? value.filter((v) => v.toLowerCase() !== x.toLowerCase()) : [...value, x]);
  const custom = value.filter((v) => !PRESET_INCLUSIONS.some((p) => p.toLowerCase() === v.toLowerCase()));

  function commit() {
    const t = draft.replace(/\s+/g, ' ').trim();
    if (t && !has(t) && value.length < 30) onChange([...value, t.slice(0, 120)]);
    setDraft('');
    input.current?.focus();
  }

  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Nələr daxildir">
      {PRESET_INCLUSIONS.map((x) => {
        const on = has(x);
        return (
          <button key={x} type="button" aria-pressed={on} onClick={() => toggle(x)} className={cn(chip, on ? 'border-primary bg-[#FFEDD5] text-primary' : 'border-line-input bg-white text-fg-2 hover:bg-page-alt')}>
            {on && <Check size={15} aria-hidden="true" />}{x}
          </button>
        );
      })}
      {custom.map((x) => (
        <span key={x} className={cn(chip, 'border-primary bg-[#FFEDD5] pr-2 text-primary')}>
          {x}
          <button type="button" aria-label={`${x} silinsin`} onClick={() => toggle(x)} className="flex size-6 items-center justify-center rounded-full hover:bg-white/70"><X size={14} /></button>
        </span>
      ))}
      {adding ? (
        <span className="inline-flex items-center gap-1.5">
          <input ref={input} autoFocus value={draft} maxLength={120} aria-label="Əlavə daxil olan xidmət" placeholder="Məsələn, Spa" onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commit(); } else if (e.key === 'Escape') { setDraft(''); setAdding(false); } }}
            onBlur={() => { if (draft.trim()) commit(); setAdding(false); }}
            className="h-10 w-44 rounded-control border border-line-input bg-white px-3 text-sm text-fg outline-none focus:border-primary" />
        </span>
      ) : (
        <button type="button" aria-label="Başqa xidmət əlavə et" onClick={() => setAdding(true)} className={cn(chip, 'border-dashed border-line-input bg-white text-fg-2 hover:bg-page-alt')}><Plus size={15} aria-hidden="true" />Əlavə et</button>
      )}
    </div>
  );
}
