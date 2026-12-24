import { Slot } from '@radix-ui/react-slot';
import { forwardRef } from 'react';
import type { AnchorHTMLAttributes, Ref } from 'react';
import { cn } from '../../internal/cn';
import styles from './Link.module.css';

export interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  /** Destination of the rendered anchor. */
  href: string;
  /** Render the single child element instead of an `a`, forwarding all props to it. */
  asChild?: boolean;
}

/** A token-driven navigation control that renders a native anchor by default. */
export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  { asChild = false, className, children, ...rest },
  ref,
) {
  const classes = cn(styles.root, className);

  if (asChild) {
    return (
      <Slot ref={ref as Ref<HTMLElement>} className={classes} {...rest}>
        {children}
      </Slot>
    );
  }

  return (
    <a ref={ref} className={classes} {...rest}>
      {children}
    </a>
  );
});

export interface NavLinkProps extends LinkProps {
  /** Marks this link as the current navigation destination. */
  active?: boolean;
}

/** A navigation link that exposes the current destination to assistive technology. */
export const NavLink = forwardRef<HTMLAnchorElement, NavLinkProps>(function NavLink(
  { active = false, className, 'aria-current': ariaCurrent, ...rest },
  ref,
) {
  return (
    <Link
      ref={ref}
      className={cn(styles.nav, className)}
      aria-current={ariaCurrent ?? (active ? 'page' : undefined)}
      data-active={active || undefined}
      {...rest}
    />
  );
});
