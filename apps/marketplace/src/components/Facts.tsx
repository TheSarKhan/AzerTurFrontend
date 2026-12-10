import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

/** Short details side by side, each marked by its own icon instead of a text separator. Empty entries are skipped. */
export function Facts({ items }: { items: [LucideIcon, ReactNode][] }) {
  return (
    <span className="facts">
      {items.filter(([, text]) => text).map(([Icon, text], i) => (
        <span key={i}>
          <Icon size="1.1em" aria-hidden="true" />
          <span>{text}</span>
        </span>
      ))}
    </span>
  );
}
