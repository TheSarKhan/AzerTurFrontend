import { Bell, Building2, LifeBuoy, MapPinned, type LucideIcon } from 'lucide-react';

/** In-app path for a notification link; the API sends admin routes as plain paths. */
export function notificationTarget(link: string | null | undefined): string | null {
  return link && link.startsWith('/') ? link : null;
}

export function notificationIcon(type: string): LucideIcon {
  if (type.startsWith('company')) return Building2;
  if (type.startsWith('tour')) return MapPinned;
  if (type.startsWith('support')) return LifeBuoy;
  return Bell;
}
