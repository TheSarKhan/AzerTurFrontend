import { createContext, useContext, type AnchorHTMLAttributes, type ComponentType, type ReactNode } from 'react';

export type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { to: string };

const DefaultLink = ({ to, ...rest }: LinkProps) => <a href={to} {...rest} />;

const LinkContext = createContext<ComponentType<LinkProps>>(DefaultLink);

/** Lets each app inject its router's Link so shared components navigate without full page loads. */
export function UiProvider({ link, children }: { link?: ComponentType<LinkProps>; children: ReactNode }) {
  return <LinkContext.Provider value={link ?? DefaultLink}>{children}</LinkContext.Provider>;
}

export function useLink() {
  return useContext(LinkContext);
}
