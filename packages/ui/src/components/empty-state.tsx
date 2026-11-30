import type { ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Illustration, type IllustrationName } from './illustration';

export type EmptyKind = 'empty' | 'search' | 'permission' | 'error';

const defaults: Record<EmptyKind, { art: IllustrationName; title: string; description: string }> = {
  empty: { art: 'empty-bookings', title: 'Hələlik heç nə yoxdur', description: 'Burada məlumat göründükdə siyahı doldurulacaq.' },
  search: { art: 'empty-search', title: 'Nəticə tapılmadı', description: 'Axtarışı və ya filtrləri dəyişib yenidən cəhd edin.' },
  permission: { art: 'empty-customers', title: 'Bu bölməyə icazəniz yoxdur', description: 'Giriş üçün şirkət rəhbərinə müraciət edin.' },
  error: { art: 'error-404', title: 'Məlumatı yükləmək alınmadı', description: 'Bir az sonra yenidən cəhd edin.' },
};

/** Four distinct situations, each with its own wording: empty, no search results, no permission, system error. */
export function EmptyState({ kind = 'empty', title, description, illustration, action, compact, className }: { kind?: EmptyKind; title?: string; description?: string; illustration?: IllustrationName; action?: ReactNode; compact?: boolean; className?: string }) {
  const d = defaults[kind];
  return (
    <div className={cn('mx-auto flex max-w-md flex-col items-center text-center', compact ? 'gap-2 px-4 py-8' : 'gap-3 px-4 py-14', className)}>
      <Illustration name={illustration ?? d.art} className={compact ? 'size-24' : 'size-36'} />
      <h3 className="type-p-section text-fg">{title ?? d.title}</h3>
      <p className="type-p-body text-fg-2">{description ?? d.description}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
