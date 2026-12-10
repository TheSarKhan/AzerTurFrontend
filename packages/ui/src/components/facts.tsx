import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

/** Short details side by side, each marked by its own icon instead of a text separator. Empty entries are skipped. */
export function Facts({ items }: { items: [LucideIcon, ReactNode][] }) {
  return (
    <span className="inline-flex max-w-full flex-wrap items-center gap-x-3.5 gap-y-1 align-top">
      {items.filter(([, text]) => text).map(([Icon, text], i) => (
        <span key={i} className="inline-flex min-w-0 items-center gap-1.5">
          <Icon size="1.1em" className="shrink-0" aria-hidden="true" />
          <span className="min-w-0 [overflow-wrap:anywhere]">{text}</span>
        </span>
      ))}
    </span>
  );
}
