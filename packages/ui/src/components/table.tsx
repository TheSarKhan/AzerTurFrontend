import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Button } from './button';
import { Checkbox } from './form';
import { Skeleton } from './feedback';
import { EmptyState } from './empty-state';

export interface Column<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  align?: 'left' | 'right' | 'center';
  /** Backend sort field; makes the header a sort button. */
  sortKey?: string;
  width?: string;
  className?: string;
  /** Hide below the tablet breakpoint to keep phone tables readable. */
  hideOnMobile?: boolean;
  /** Stays at the right edge when the table scrolls sideways: for the column that holds the row's action. */
  pinned?: boolean;
}

const alignClass = { left: 'text-left', right: 'text-right', center: 'text-center' } as const;
const pinnedClass = 'sticky right-0 border-l border-line bg-inherit';

/** "createdAt,desc" — the same string the API's `sort` parameter takes. */
export type SortState = string | null;

function nextSort(current: SortState, key: string): SortState {
  if (!current || !current.startsWith(`${key},`)) return `${key},asc`;
  return current.endsWith(',asc') ? `${key},desc` : null;
}

export interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[] | undefined;
  rowKey: (row: T) => string;
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  /** Shown when there are no rows; pass `filtered` so "no results" and "nothing yet" read differently. */
  emptyState?: ReactNode;
  filtered?: boolean;
  sort?: SortState;
  onSortChange?: (sort: SortState) => void;
  onRowClick?: (row: T) => void;
  selectable?: boolean;
  selected?: string[];
  onSelectedChange?: (keys: string[]) => void;
  caption: string;
  skeletonRows?: number;
}

/**
 * White rows, cool grey header (44px), 56px rows, horizontal 1px dividers only. Numbers right aligned.
 * Scrolls sideways inside its own box on narrow screens; the page itself never overflows.
 */
export function DataTable<T>({ columns, rows, rowKey, loading, error, onRetry, emptyState, filtered, sort, onSortChange, onRowClick, selectable, selected = [], onSelectedChange, caption, skeletonRows = 6 }: DataTableProps<T>) {
  const id = useId();
  const keys = (rows ?? []).map(rowKey);
  const allSelected = keys.length > 0 && keys.every((k) => selected.includes(k));
  const toggleAll = () => onSelectedChange?.(allSelected ? selected.filter((k) => !keys.includes(k)) : Array.from(new Set([...selected, ...keys])));
  const toggle = (k: string) => onSelectedChange?.(selected.includes(k) ? selected.filter((x) => x !== k) : [...selected, k]);
  const colSpan = columns.length + (selectable ? 1 : 0);

  let body: ReactNode;
  if (error) {
    body = (
      <tr>
        <td colSpan={colSpan}>
          <EmptyState kind="error" compact action={onRetry && <Button variant="secondary" onClick={onRetry}>Yenidən yüklə</Button>} />
        </td>
      </tr>
    );
  } else if (loading && !rows?.length) {
    body = Array.from({ length: skeletonRows }, (_, r) => (
      <tr key={r} className="h-14 border-b border-line last:border-0">
        {selectable && <td className="w-12 px-4" />}
        {columns.map((c) => (
          <td key={c.key} className={cn('px-4', c.hideOnMobile && 'max-md:hidden')}>
            <Skeleton className="h-4 w-3/4" />
          </td>
        ))}
      </tr>
    ));
  } else if (!rows?.length) {
    body = (
      <tr>
        <td colSpan={colSpan}>{emptyState ?? <EmptyState kind={filtered ? 'search' : 'empty'} compact />}</td>
      </tr>
    );
  } else {
    body = rows.map((row) => {
      const k = rowKey(row);
      const clickable = Boolean(onRowClick);
      return (
        <tr
          key={k}
          aria-selected={selectable ? selected.includes(k) : undefined}
          onClick={clickable ? () => onRowClick?.(row) : undefined}
          onKeyDown={clickable ? (e) => (e.key === 'Enter' ? onRowClick?.(row) : undefined) : undefined}
          tabIndex={clickable ? 0 : undefined}
          className={cn('h-14 border-b border-line bg-white last:border-0', clickable && 'cursor-pointer hover:bg-page-alt', selected.includes(k) && 'bg-selected')}
        >
          {selectable && (
            <td className="w-12 px-4" onClick={(e) => e.stopPropagation()}>
              <Checkbox label={<span className="sr-only">Sətri seç</span>} checked={selected.includes(k)} onChange={() => toggle(k)} />
            </td>
          )}
          {columns.map((c) => (
            <td key={c.key} className={cn('type-p-body px-4 align-middle text-fg', alignClass[c.align ?? 'left'], c.align === 'right' && 'num', c.hideOnMobile && 'max-md:hidden', c.pinned && pinnedClass, c.className)}>
              {c.cell(row)}
            </td>
          ))}
        </tr>
      );
    });
  }

  return (
    <div className="relative min-w-0 max-w-full overflow-x-auto rounded-card border border-line bg-white" aria-busy={loading || undefined}>
      <table className="w-full min-w-[640px] border-collapse" aria-describedby={`${id}-cap`}>
        <caption id={`${id}-cap`} className="sr-only">
          {caption}
        </caption>
        <thead>
          <tr className="h-11 border-b border-line bg-page-alt">
            {selectable && (
              <th scope="col" className="w-12 px-4">
                <Checkbox label={<span className="sr-only">Hamısını seç</span>} checked={allSelected} onChange={toggleAll} />
              </th>
            )}
            {columns.map((c) => {
              const active = c.sortKey && sort?.startsWith(`${c.sortKey},`);
              const dir = active ? (sort!.endsWith(',asc') ? 'ascending' : 'descending') : undefined;
              return (
                <th
                  key={c.key}
                  scope="col"
                  aria-sort={c.sortKey ? (dir ?? 'none') : undefined}
                  style={c.width ? { width: c.width } : undefined}
                  className={cn('px-4 text-xs font-semibold text-fg-2', alignClass[c.align ?? 'left'], c.hideOnMobile && 'max-md:hidden', c.pinned && pinnedClass)}
                >
                  {c.sortKey && onSortChange ? (
                    <button type="button" onClick={() => onSortChange(nextSort(sort ?? null, c.sortKey!))} className={cn('inline-flex items-center gap-1 rounded-item hover:text-fg', c.align === 'right' && 'flex-row-reverse')}>
                      {c.header}
                      {active ? dir === 'ascending' ? <ArrowUp size={14} /> : <ArrowDown size={14} /> : <ChevronsUpDown size={14} className="text-muted" />}
                    </button>
                  ) : (
                    c.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>{body}</tbody>
      </table>
    </div>
  );
}

/** Row of search, filters and actions that sits above a table. */
export function Toolbar({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('mb-4 flex flex-wrap items-center gap-3', className)}>{children}</div>;
}
