import { Bell, Building2, CalendarCheck, Send, Users, Wallet, type LucideIcon } from 'lucide-react';

/** Routes this app already has; links to modules that are not built yet are marked read but not followed. */
const KNOWN = ['/bookings', '/requests', '/customers', '/services', '/company', '/finance', '/team', '/reports'];

/** Hosts whose absolute links point at this very app (the API sends full URLs for some events). */
function ownHosts(): string[] {
  const configured = (import.meta.env.VITE_BUSINESS_URL as string | undefined)?.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  return [window.location.host, 'business.aztrip.online', ...(configured ? [configured] : [])];
}

/** In-app path for a notification link, or null when it points elsewhere or at a module that is not built yet. */
export function notificationTarget(link: string | null | undefined): string | null {
  if (!link) return null;
  let path: string;
  if (link.startsWith('/')) path = link;
  else {
    try {
      const u = new URL(link);
      if (!ownHosts().includes(u.host)) return null;
      path = `${u.pathname}${u.search}`;
    } catch {
      return null;
    }
  }
  return KNOWN.some((p) => path === p || path.startsWith(`${p}/`) || path.startsWith(`${p}?`)) ? path : null;
}

export function notificationIcon(type: string): LucideIcon {
  if (type.startsWith('booking')) return CalendarCheck;
  if (type.startsWith('request')) return Send;
  if (type.startsWith('lead') || type.startsWith('customer')) return Users;
  if (type.startsWith('company')) return Building2;
  if (type.startsWith('payment') || type.startsWith('settlement') || type.startsWith('commission')) return Wallet;
  return Bell;
}
