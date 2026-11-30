import { Check } from 'lucide-react';
import { cn } from '../lib/cn';

export interface StepDef {
  label: string;
  done?: boolean;
  optional?: boolean;
}

/**
 * Horizontal wizard header. Every step can be opened directly; a finished step shows a tick, an optional one says so.
 * Under 768px it collapses to "Addım 2 / 7" with a thin progress bar so the form keeps the screen.
 */
export function Stepper({ steps, current, onSelect, className }: { steps: StepDef[]; current: number; onSelect: (index: number) => void; className?: string }) {
  const s = steps[current];
  return (
    <nav aria-label="Addımlar" className={className}>
      <div className="md:hidden">
        <div className="flex items-baseline justify-between">
          <p className="type-p-card text-fg">{s?.label}</p>
          <p className="num type-caption text-muted">Addım {current + 1} / {steps.length}</p>
        </div>
        <div className="mt-2 flex gap-1" role="presentation">
          {steps.map((_, i) => <span key={i} className={cn('h-1 flex-1 rounded-full', i <= current ? 'bg-primary' : 'bg-line')} />)}
        </div>
      </div>
      <ol className="hidden items-start md:flex">
        {steps.map((st, i) => {
          const active = i === current;
          return (
            <li key={st.label} className="relative flex min-w-0 flex-1 flex-col items-center">
              {i > 0 && <span className={cn('absolute left-[-50%] right-[50%] top-4 h-px', i <= current || steps[i - 1]?.done ? 'bg-primary/40' : 'bg-line')} aria-hidden="true" />}
              <button type="button" onClick={() => onSelect(i)} aria-current={active ? 'step' : undefined} className="group relative z-10 flex w-full flex-col items-center gap-1.5 rounded-item px-1 py-0.5">
                <span className={cn('num flex size-8 items-center justify-center rounded-full text-sm font-bold transition-colors', active ? 'bg-primary text-white' : st.done ? 'bg-success text-white' : 'border border-line-input bg-white text-fg-2 group-hover:border-fg-2')}>
                  {st.done && !active ? <Check size={16} strokeWidth={3} aria-label="Tamamlanıb" /> : i + 1}
                </span>
                <span className={cn('max-w-full truncate text-xs font-semibold', active ? 'text-primary' : 'text-fg-2 group-hover:text-fg')}>{st.label}</span>
                {st.optional && !st.done && <span className="-mt-1 text-[11px] text-muted">istəyə bağlı</span>}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
