import { forwardRef, useId } from 'react';
import type { ComponentPropsWithoutRef, HTMLAttributes } from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cn } from '../../internal/cn';
import styles from './Sidebar.module.css';

export interface SidebarRootProps extends HTMLAttributes<HTMLElement> {
  /** Collapses the sidebar to the tokenized compact width. */
  collapsed?: boolean;
}

/** Presentational application sidebar shell. */
export const SidebarRoot = forwardRef<HTMLElement, SidebarRootProps>(function SidebarRoot(
  { className, collapsed = false, ...rest },
  ref,
) {
  return (
    <aside
      ref={ref}
      data-collapsed={collapsed || undefined}
      className={cn(styles.root, collapsed && styles.collapsed, className)}
      {...rest}
    />
  );
});

export type SidebarHeaderProps = HTMLAttributes<HTMLDivElement>;

export const SidebarHeader = forwardRef<HTMLDivElement, SidebarHeaderProps>(function SidebarHeader(
  { className, ...rest },
  ref,
) {
  return <div ref={ref} className={cn(styles.header, className)} {...rest} />;
});

export type SidebarContentProps = HTMLAttributes<HTMLDivElement>;

export const SidebarContent = forwardRef<HTMLDivElement, SidebarContentProps>(
  function SidebarContent({ className, ...rest }, ref) {
    return <div ref={ref} className={cn(styles.content, className)} {...rest} />;
  },
);

export interface SidebarGroupProps extends HTMLAttributes<HTMLDivElement> {
  /** Associates the group with a visible or visually hidden heading label. */
  labelledBy?: string;
}

export const SidebarGroup = forwardRef<HTMLDivElement, SidebarGroupProps>(function SidebarGroup(
  { className, labelledBy, ...rest },
  ref,
) {
  return (
    <div
      ref={ref}
      role="group"
      aria-labelledby={labelledBy}
      className={cn(styles.group, className)}
      {...rest}
    />
  );
});

export type SidebarGroupLabelProps = HTMLAttributes<HTMLHeadingElement>;

export const SidebarGroupLabel = forwardRef<HTMLHeadingElement, SidebarGroupLabelProps>(
  function SidebarGroupLabel({ className, id, ...rest }, ref) {
    const generatedId = useId();
    return (
      <h2 ref={ref} id={id ?? generatedId} className={cn(styles.groupLabel, className)} {...rest} />
    );
  },
);

export interface SidebarItemProps extends ComponentPropsWithoutRef<'a'> {
  active?: boolean;
  asChild?: boolean;
}

/** Sidebar navigation/action item. */
export const SidebarItem = forwardRef<HTMLAnchorElement, SidebarItemProps>(function SidebarItem(
  { className, active = false, asChild = false, children, ...rest },
  ref,
) {
  const Comp = asChild ? Slot : 'a';
  return (
    <Comp
      ref={ref as never}
      data-active={active || undefined}
      aria-current={active ? 'page' : undefined}
      className={cn(styles.item, className)}
      {...rest}
    >
      {asChild ? children : <span className={styles.itemLabel}>{children}</span>}
    </Comp>
  );
});

export type SidebarFooterProps = HTMLAttributes<HTMLDivElement>;

export const SidebarFooter = forwardRef<HTMLDivElement, SidebarFooterProps>(function SidebarFooter(
  { className, ...rest },
  ref,
) {
  return <div ref={ref} className={cn(styles.footer, className)} {...rest} />;
});

export const Sidebar = Object.assign(SidebarRoot, {
  Root: SidebarRoot,
  Header: SidebarHeader,
  Content: SidebarContent,
  Group: SidebarGroup,
  GroupLabel: SidebarGroupLabel,
  Item: SidebarItem,
  Footer: SidebarFooter,
});
