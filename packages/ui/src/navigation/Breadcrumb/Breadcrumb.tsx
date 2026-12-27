import { forwardRef } from 'react';
import type {
  AnchorHTMLAttributes,
  HTMLAttributes,
  LiHTMLAttributes,
  OlHTMLAttributes,
} from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cn } from '../../internal/cn';
import { Icon } from '../../primitives/Icon/Icon';
import styles from './Breadcrumb.module.css';

export type BreadcrumbRootProps = HTMLAttributes<HTMLElement>;

export const BreadcrumbRoot = forwardRef<HTMLDivElement, BreadcrumbRootProps>(
  function BreadcrumbRoot({ className, ...rest }, ref) {
    return <div ref={ref} className={cn(styles.root, className)} {...rest} />;
  },
);

export interface BreadcrumbNavProps extends HTMLAttributes<HTMLElement> {
  'aria-label'?: string;
}

/** Landmark navigation for breadcrumbs. */
export const BreadcrumbNav = forwardRef<HTMLElement, BreadcrumbNavProps>(function BreadcrumbNav(
  { className, 'aria-label': ariaLabel = 'Breadcrumb', ...rest },
  ref,
) {
  return <nav ref={ref} aria-label={ariaLabel} className={cn(styles.nav, className)} {...rest} />;
});

export type BreadcrumbListProps = OlHTMLAttributes<HTMLOListElement>;

export const BreadcrumbList = forwardRef<HTMLOListElement, BreadcrumbListProps>(
  function BreadcrumbList({ className, ...rest }, ref) {
    return <ol ref={ref} className={cn(styles.list, className)} {...rest} />;
  },
);

export type BreadcrumbItemProps = LiHTMLAttributes<HTMLLIElement>;

export const BreadcrumbItem = forwardRef<HTMLLIElement, BreadcrumbItemProps>(
  function BreadcrumbItem({ className, ...rest }, ref) {
    return <li ref={ref} className={cn(styles.item, className)} {...rest} />;
  },
);

export interface BreadcrumbLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  current?: boolean;
  asChild?: boolean;
}

/** Breadcrumb link or current-page label. */
export const BreadcrumbLink = forwardRef<HTMLElement, BreadcrumbLinkProps>(function BreadcrumbLink(
  { className, current = false, asChild = false, href, children, ...rest },
  ref,
) {
  if (current) {
    return (
      <span
        ref={ref as never}
        aria-current="page"
        data-current="true"
        className={cn(styles.link, styles.current, className)}
      >
        {children}
      </span>
    );
  }

  const Comp = asChild ? Slot : 'a';
  return (
    <Comp ref={ref as never} href={href} className={cn(styles.link, className)} {...rest}>
      {children}
    </Comp>
  );
});

export type BreadcrumbSeparatorProps = LiHTMLAttributes<HTMLLIElement>;

export const BreadcrumbSeparator = forwardRef<HTMLLIElement, BreadcrumbSeparatorProps>(
  function BreadcrumbSeparator({ className, children, ...rest }, ref) {
    return (
      <li
        ref={ref}
        role="presentation"
        aria-hidden="true"
        className={cn(styles.separator, className)}
        {...rest}
      >
        {children ?? <Icon name="chevron-right" size="sm" />}
      </li>
    );
  },
);

export type BreadcrumbEllipsisProps = HTMLAttributes<HTMLSpanElement>;

export const BreadcrumbEllipsis = forwardRef<HTMLSpanElement, BreadcrumbEllipsisProps>(
  function BreadcrumbEllipsis({ className, ...rest }, ref) {
    return (
      <span
        ref={ref}
        role="presentation"
        aria-hidden="true"
        className={cn(styles.ellipsis, className)}
        {...rest}
      >
        <Icon name="ellipsis" size="sm" />
      </span>
    );
  },
);

export const Breadcrumb = Object.assign(BreadcrumbRoot, {
  Root: BreadcrumbRoot,
  Nav: BreadcrumbNav,
  List: BreadcrumbList,
  Item: BreadcrumbItem,
  Link: BreadcrumbLink,
  Separator: BreadcrumbSeparator,
  Ellipsis: BreadcrumbEllipsis,
});
