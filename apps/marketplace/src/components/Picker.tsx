import { ChevronDown } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';

/** "gence" finds "Gəncə" and "istanbul" finds "İstanbul". */
const fold = (text: string) => text.toLocaleLowerCase('az').replace(/ə/g, 'e').replace(/ı/g, 'i').normalize('NFD').replace(/\p{M}/gu, '');

const SHOWN = 100;

/** A dropdown that is filtered by typing. The list opens upwards because it sits at the bottom of a dialog. */
export function Picker({ label, value, options, onPick, placeholder, disabled, loading, icon }: {
  label: string; value: string; options: string[]; onPick: (option: string) => void; placeholder: string; disabled?: boolean; loading?: boolean; icon?: (option: string) => ReactNode;
}) {
  const id = useId();
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  const found = useMemo(() => {
    const q = fold(query.trim());
    if (!q) return options.slice(0, SHOWN);
    const starts: string[] = [];
    const contains: string[] = [];
    for (const option of options) {
      const at = fold(option).indexOf(q);
      if (at === 0) starts.push(option);
      else if (at > 0) contains.push(option);
    }
    return [...starts, ...contains].slice(0, SHOWN);
  }, [options, query]);

  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [active, open]);

  function show() {
    if (open || disabled) return;
    setQuery('');
    setActive(Math.max(0, options.slice(0, SHOWN).indexOf(value)));
    setOpen(true);
  }
  function pick(option: string) {
    onPick(option);
    setOpen(false);
  }

  return (
    <div className="me-field">
      <label htmlFor={id}>{label}</label>
      <div className="me-combo">
        <input
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={open && found[active] ? `${id}-${active}` : undefined}
          autoComplete="off"
          disabled={disabled}
          value={open ? query : value}
          placeholder={open && value ? value : placeholder}
          onClick={show}
          onBlur={() => setOpen(false)}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              if (!open) return show();
              setActive((i) => Math.min(found.length - 1, Math.max(0, i + (e.key === 'ArrowDown' ? 1 : -1))));
            } else if (e.key === 'Enter' && open) {
              e.preventDefault();
              if (found[active]) pick(found[active]);
            } else if (e.key === 'Escape' && open) {
              e.preventDefault(); // closes the list, not the dialog around it
              setOpen(false);
            }
          }}
        />
        <ChevronDown size={17} aria-hidden="true" />
        {open && (
          // keeping the focus in the input lets the list be clicked and scrolled without closing
          <ul ref={list} id={`${id}-list`} role="listbox" aria-label={label} className="me-options" onMouseDown={(e) => e.preventDefault()}>
            {found.map((option, i) => (
              <li key={option} id={`${id}-${i}`} role="option" aria-selected={option === value} className={i === active ? 'active' : ''} onClick={() => pick(option)}>
                {icon?.(option)}
                {option}
              </li>
            ))}
            {!found.length && <li className="me-none">{loading ? 'Yüklənir...' : 'Tapılmadı'}</li>}
          </ul>
        )}
      </div>
    </div>
  );
}
