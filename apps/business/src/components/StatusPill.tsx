import type { Tone } from '@aztrip/ui';
import type { ReactNode } from 'react';

const tones: Record<Tone, string> = {
  success: 'bg-[#DCFCE7] text-[#15803D]',
  warning: 'bg-[#FEF3C7] text-[#A16207]',
  danger: 'bg-[#FEE2E2] text-[#B91C1C]',
  info: 'bg-[#DBEAFE] text-[#1D4ED8]',
  neutral: 'border border-line bg-white text-fg-2',
};

/** Status as a soft tinted label; the text always carries the meaning, colour only reinforces it. */
export function StatusPill({ tone = 'neutral', children, size = 'md' }: { tone?: Tone; children: ReactNode; size?: 'sm' | 'md' }) {
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full font-semibold ${size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-sm'} ${tones[tone]}`}>{children}</span>;
}
