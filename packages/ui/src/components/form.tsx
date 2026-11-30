import { Check, ChevronDown, Eye, EyeOff, Search, X } from 'lucide-react';
import {
  createContext,
  forwardRef,
  useContext,
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { cn } from '../lib/cn';

// ---------------- Field ----------------
interface FieldState {
  id: string;
  describedBy?: string;
  invalid: boolean;
  required: boolean;
}
const FieldContext = createContext<FieldState | null>(null);

/** Label above the control, helper or error below. Children pick up id and ARIA wiring automatically. */
export function Field({ label, helper, error, required, children, className, hideLabel }: { label: string; helper?: string; error?: string; required?: boolean; children: ReactNode; className?: string; hideLabel?: boolean }) {
  const id = useId();
  const messageId = `${id}-msg`;
  const state: FieldState = { id, describedBy: error || helper ? messageId : undefined, invalid: Boolean(error), required: Boolean(required) };
  return (
    <FieldContext.Provider value={state}>
      <div className={cn('flex flex-col gap-1.5', className)}>
        <label htmlFor={id} className={cn('type-label text-fg', hideLabel && 'sr-only')}>
          {label}
          {required && (
            <span className="text-danger" aria-hidden="true">
              {' '}
              *
            </span>
          )}
        </label>
        {children}
        {error ? (
          <p id={messageId} className="type-caption text-danger">
            {error}
          </p>
        ) : (
          helper && (
            <p id={messageId} className="type-caption text-muted">
              {helper}
            </p>
          )
        )}
      </div>
    </FieldContext.Provider>
  );
}

export function useFieldState(): Partial<FieldState> {
  return useContext(FieldContext) ?? {};
}

const control =
  'h-11 w-full rounded-control border bg-white px-3 text-base text-fg transition-colors duration-150 placeholder:text-muted hover:border-fg-2 disabled:cursor-not-allowed disabled:bg-page-alt disabled:text-muted [&[readonly]]:bg-page-alt';

function controlBorder(invalid?: boolean) {
  return invalid ? 'border-danger' : 'border-line-input';
}

// ---------------- Input ----------------
export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
  startIcon?: ReactNode;
  suffix?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ invalid, startIcon, suffix, className, id, ...rest }, ref) {
  const f = useFieldState();
  const bad = invalid ?? f.invalid;
  return (
    <div className="relative">
      {startIcon && <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted">{startIcon}</span>}
      <input
        ref={ref}
        id={id ?? f.id}
        aria-invalid={bad || undefined}
        aria-describedby={f.describedBy}
        required={rest.required ?? f.required}
        className={cn(control, controlBorder(bad), !!startIcon && 'pl-10', !!suffix && 'pr-12', className)}
        {...rest}
      />
      {suffix && <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted">{suffix}</span>}
    </div>
  );
});

export const PasswordInput = forwardRef<HTMLInputElement, Omit<InputProps, 'type' | 'suffix'>>(function PasswordInput(props, ref) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <Input ref={ref} type={shown ? 'text' : 'password'} className="pr-12" {...props} />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        aria-label={shown ? 'Parolu gizlət' : 'Parolu göstər'}
        aria-pressed={shown}
        className="absolute inset-y-0 right-1 my-auto flex size-10 items-center justify-center rounded-item text-muted hover:text-fg"
      >
        {shown ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
});

export function SearchInput({ value, onChange, placeholder = 'Axtarış', className, label = 'Axtarış' }: { value: string; onChange: (value: string) => void; placeholder?: string; className?: string; label?: string }) {
  return (
    <div className={cn('relative', className)}>
      <Search size={18} className="pointer-events-none absolute inset-y-0 left-3 my-auto text-muted" aria-hidden="true" />
      <input
        type="search"
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn(control, 'border-line-input pl-10 pr-10 [&::-webkit-search-cancel-button]:hidden')}
      />
      {value && (
        <button type="button" onClick={() => onChange('')} aria-label="Təmizlə" className="absolute inset-y-0 right-1 my-auto flex size-9 items-center justify-center rounded-item text-muted hover:text-fg">
          <X size={16} />
        </button>
      )}
    </div>
  );
}

// ---------------- Textarea ----------------
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }>(function Textarea({ invalid, className, id, rows = 4, ...rest }, ref) {
  const f = useFieldState();
  const bad = invalid ?? f.invalid;
  return (
    <textarea
      ref={ref}
      id={id ?? f.id}
      rows={rows}
      aria-invalid={bad || undefined}
      aria-describedby={f.describedBy}
      className={cn(control, 'h-auto min-h-24 resize-y py-2.5', controlBorder(bad), className)}
      {...rest}
    />
  );
});

// ---------------- Select (native, styled) ----------------
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }>(function Select({ invalid, className, id, children, ...rest }, ref) {
  const f = useFieldState();
  const bad = invalid ?? f.invalid;
  return (
    <div className="relative">
      <select
        ref={ref}
        id={id ?? f.id}
        aria-invalid={bad || undefined}
        aria-describedby={f.describedBy}
        className={cn(control, 'appearance-none pr-10', controlBorder(bad), className)}
        {...rest}
      >
        {children}
      </select>
      <ChevronDown size={18} className="pointer-events-none absolute inset-y-0 right-3 my-auto text-muted" aria-hidden="true" />
    </div>
  );
});

// ---------------- Checkbox and Radio ----------------
export const Checkbox = forwardRef<HTMLInputElement, Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { label: ReactNode; description?: string }>(function Checkbox({ label, description, className, ...rest }, ref) {
  return (
    <label className={cn('flex cursor-pointer items-start gap-3 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60', className)}>
      <span className="relative mt-0.5 flex size-5 shrink-0">
        <input ref={ref} type="checkbox" className="peer size-5 appearance-none rounded-check border border-line-input bg-white transition-colors checked:border-primary checked:bg-primary indeterminate:border-primary indeterminate:bg-primary" {...rest} />
        <Check size={14} strokeWidth={3} className="pointer-events-none absolute inset-0 m-auto text-white opacity-0 peer-checked:opacity-100" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="type-p-body block text-fg">{label}</span>
        {description && <span className="type-caption block text-muted">{description}</span>}
      </span>
    </label>
  );
});

export const Radio = forwardRef<HTMLInputElement, Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { label: ReactNode; description?: string }>(function Radio({ label, description, className, ...rest }, ref) {
  return (
    <label className={cn('flex cursor-pointer items-start gap-3 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60', className)}>
      <input ref={ref} type="radio" className="mt-0.5 size-5 shrink-0 appearance-none rounded-full border border-line-input bg-white transition-all checked:border-[6px] checked:border-primary" {...rest} />
      <span className="min-w-0">
        <span className="type-p-body block text-fg">{label}</span>
        {description && <span className="type-caption block text-muted">{description}</span>}
      </span>
    </label>
  );
});

export function RadioGroup<T extends string>({ name, value, onChange, options, legend, direction = 'column' }: { name: string; value: T | null; onChange: (value: T) => void; options: { value: T; label: ReactNode; description?: string; disabled?: boolean }[]; legend?: string; direction?: 'row' | 'column' }) {
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      {legend && <legend className="type-label mb-2 text-fg">{legend}</legend>}
      <div className={cn('flex gap-3', direction === 'column' ? 'flex-col' : 'flex-row flex-wrap gap-x-6')}>
        {options.map((o) => (
          <Radio key={o.value} name={name} value={o.value} checked={value === o.value} disabled={o.disabled} onChange={() => onChange(o.value)} label={o.label} description={o.description} />
        ))}
      </div>
    </fieldset>
  );
}

/** Standard vertical rhythm of a form: 20px between fields. */
export function FormStack({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('flex flex-col gap-5', className)}>{children}</div>;
}
