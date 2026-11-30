import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Spinner } from './feedback';
import { useLink, type LinkProps } from './provider';

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'xl';

const base =
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-control border font-semibold whitespace-nowrap select-none transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50';
const variants: Record<ButtonVariant, string> = {
  primary: 'border-primary bg-primary text-white hover:border-primary-hover hover:bg-primary-hover',
  secondary: 'border-line-input bg-white text-fg hover:bg-page-alt',
  tertiary: 'border-transparent bg-transparent text-primary hover:bg-selected',
  danger: 'border-danger bg-danger text-white hover:border-danger-hover hover:bg-danger-hover',
};
const sizes: Record<ButtonSize, string> = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-11 px-4 text-sm',
  lg: 'h-12 px-6 text-base',
  xl: 'h-[52px] px-7 text-base',
};

export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', extra?: string) {
  return cn(base, variants[variant], sizes[size], extra);
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  iconStart?: ReactNode;
  iconEnd?: ReactNode;
  fullWidth?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading, iconStart, iconEnd, fullWidth, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClass(variant, size, cn(fullWidth && 'w-full', className))}
      {...rest}
    >
      {loading ? <Spinner size={16} /> : iconStart}
      {children}
      {!loading && iconEnd}
    </button>
  );
});

export interface ButtonLinkProps extends LinkProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  iconStart?: ReactNode;
  iconEnd?: ReactNode;
  fullWidth?: boolean;
}

/** A link that looks like a button; uses the app's router link when one is provided. */
export function ButtonLink({ variant = 'primary', size = 'md', iconStart, iconEnd, fullWidth, className, children, ...rest }: ButtonLinkProps) {
  const Link = useLink();
  return (
    <Link className={buttonClass(variant, size, cn(fullWidth && 'w-full', className))} {...rest}>
      {iconStart}
      {children}
      {iconEnd}
    </Link>
  );
}

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  variant?: 'plain' | 'bordered';
  size?: 'md' | 'lg';
}

/** Icon-only control; `label` is the accessible name and the tooltip text. */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, variant = 'plain', size = 'md', className, children, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-control text-fg-2 transition-colors duration-150 hover:bg-page-alt hover:text-fg disabled:pointer-events-none disabled:opacity-50',
        size === 'md' ? 'size-10 max-md:size-11' : 'size-12',
        variant === 'bordered' && 'border border-line-input bg-white',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
});
