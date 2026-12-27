'use client';

import * as ContextMenuPrimitive from '@radix-ui/react-context-menu';
import { forwardRef } from 'react';
import type { ComponentPropsWithoutRef, HTMLAttributes } from 'react';
import { cn } from '../../internal/cn';
import { Icon } from '../../primitives/Icon/Icon';
import styles from './ContextMenu.module.css';

export type ContextMenuRootProps = ComponentPropsWithoutRef<typeof ContextMenuPrimitive.Root>;

/** Owns the open state of a context menu. */
function ContextMenuRoot(props: ContextMenuRootProps) {
  return <ContextMenuPrimitive.Root {...props} />;
}

export type ContextMenuTriggerProps = ComponentPropsWithoutRef<typeof ContextMenuPrimitive.Trigger>;

/** Region that opens the menu on right click or the context-menu key. */
export const ContextMenuTrigger = forwardRef<HTMLSpanElement, ContextMenuTriggerProps>(
  function ContextMenuTrigger({ className, ...rest }, ref) {
    return (
      <ContextMenuPrimitive.Trigger ref={ref} className={cn(styles.trigger, className)} {...rest} />
    );
  },
);

export type ContextMenuPortalProps = ComponentPropsWithoutRef<typeof ContextMenuPrimitive.Portal>;

/** Portals context menu content to the document body. */
export function ContextMenuPortal(props: ContextMenuPortalProps) {
  return <ContextMenuPrimitive.Portal {...props} />;
}

type ContextMenuAccessibleName =
  | { 'aria-label': string; 'aria-labelledby'?: never }
  | { 'aria-labelledby': string; 'aria-label'?: never };

export type ContextMenuContentProps = Omit<
  ComponentPropsWithoutRef<typeof ContextMenuPrimitive.Content>,
  'aria-label' | 'aria-labelledby'
> &
  ContextMenuAccessibleName;

/** Floating context menu surface; requires an accessible name. */
export const ContextMenuContent = forwardRef<HTMLDivElement, ContextMenuContentProps>(
  function ContextMenuContent({ className, ...rest }, ref) {
    return (
      <ContextMenuPortal>
        <ContextMenuPrimitive.Content
          ref={ref}
          className={cn(styles.content, className)}
          {...rest}
        />
      </ContextMenuPortal>
    );
  },
);

export type ContextMenuItemProps = ComponentPropsWithoutRef<typeof ContextMenuPrimitive.Item>;

/** Selectable context-menu action. */
export const ContextMenuItem = forwardRef<HTMLDivElement, ContextMenuItemProps>(
  function ContextMenuItem({ className, ...rest }, ref) {
    return <ContextMenuPrimitive.Item ref={ref} className={cn(styles.item, className)} {...rest} />;
  },
);

export type ContextMenuLabelProps = ComponentPropsWithoutRef<typeof ContextMenuPrimitive.Label>;

/** Non-interactive label inside the menu. */
export const ContextMenuLabel = forwardRef<HTMLDivElement, ContextMenuLabelProps>(
  function ContextMenuLabel({ className, ...rest }, ref) {
    return (
      <ContextMenuPrimitive.Label ref={ref} className={cn(styles.label, className)} {...rest} />
    );
  },
);

export type ContextMenuSeparatorProps = ComponentPropsWithoutRef<
  typeof ContextMenuPrimitive.Separator
>;

/** Divider between menu groups. */
export const ContextMenuSeparator = forwardRef<HTMLDivElement, ContextMenuSeparatorProps>(
  function ContextMenuSeparator({ className, ...rest }, ref) {
    return (
      <ContextMenuPrimitive.Separator
        ref={ref}
        className={cn(styles.separator, className)}
        {...rest}
      />
    );
  },
);

export type ContextMenuGroupProps = ComponentPropsWithoutRef<typeof ContextMenuPrimitive.Group>;

/** Group of related menu items. */
export const ContextMenuGroup = forwardRef<HTMLDivElement, ContextMenuGroupProps>(
  function ContextMenuGroup({ className, ...rest }, ref) {
    return (
      <ContextMenuPrimitive.Group ref={ref} className={cn(styles.group, className)} {...rest} />
    );
  },
);

export type ContextMenuCheckboxItemProps = ComponentPropsWithoutRef<
  typeof ContextMenuPrimitive.CheckboxItem
>;

/** Menu item with a checked state. */
export const ContextMenuCheckboxItem = forwardRef<HTMLDivElement, ContextMenuCheckboxItemProps>(
  function ContextMenuCheckboxItem({ className, children, ...rest }, ref) {
    return (
      <ContextMenuPrimitive.CheckboxItem
        ref={ref}
        className={cn(styles.item, styles.checkable, className)}
        {...rest}
      >
        <span className={styles.indicatorSlot} aria-hidden="true">
          <ContextMenuPrimitive.ItemIndicator>
            <Icon name="check" size="sm" />
          </ContextMenuPrimitive.ItemIndicator>
        </span>
        {children}
      </ContextMenuPrimitive.CheckboxItem>
    );
  },
);

export type ContextMenuRadioGroupProps = ComponentPropsWithoutRef<
  typeof ContextMenuPrimitive.RadioGroup
>;

/** Group of mutually exclusive radio items. */
export const ContextMenuRadioGroup = forwardRef<HTMLDivElement, ContextMenuRadioGroupProps>(
  function ContextMenuRadioGroup({ className, ...rest }, ref) {
    return (
      <ContextMenuPrimitive.RadioGroup
        ref={ref}
        className={cn(styles.group, className)}
        {...rest}
      />
    );
  },
);

export type ContextMenuRadioItemProps = ComponentPropsWithoutRef<
  typeof ContextMenuPrimitive.RadioItem
>;

/** Menu item in a mutually exclusive group. */
export const ContextMenuRadioItem = forwardRef<HTMLDivElement, ContextMenuRadioItemProps>(
  function ContextMenuRadioItem({ className, children, ...rest }, ref) {
    return (
      <ContextMenuPrimitive.RadioItem
        ref={ref}
        className={cn(styles.item, styles.checkable, className)}
        {...rest}
      >
        <span className={styles.indicatorSlot} aria-hidden="true">
          <ContextMenuPrimitive.ItemIndicator>
            <Icon name="circle" size="sm" />
          </ContextMenuPrimitive.ItemIndicator>
        </span>
        {children}
      </ContextMenuPrimitive.RadioItem>
    );
  },
);

export type ContextMenuSubTriggerProps = ComponentPropsWithoutRef<
  typeof ContextMenuPrimitive.SubTrigger
>;

/** Item that opens a nested submenu. */
export const ContextMenuSubTrigger = forwardRef<HTMLDivElement, ContextMenuSubTriggerProps>(
  function ContextMenuSubTrigger({ className, children, ...rest }, ref) {
    return (
      <ContextMenuPrimitive.SubTrigger
        ref={ref}
        className={cn(styles.item, styles.subTrigger, className)}
        {...rest}
      >
        {children}
        <Icon name="chevron-right" size="sm" className={styles.subIcon ?? ''} />
      </ContextMenuPrimitive.SubTrigger>
    );
  },
);

export type ContextMenuSubContentProps = ComponentPropsWithoutRef<
  typeof ContextMenuPrimitive.SubContent
>;

/** Nested submenu surface. */
export const ContextMenuSubContent = forwardRef<HTMLDivElement, ContextMenuSubContentProps>(
  function ContextMenuSubContent({ className, ...rest }, ref) {
    return (
      <ContextMenuPortal>
        <ContextMenuPrimitive.SubContent
          ref={ref}
          className={cn(styles.content, className)}
          {...rest}
        />
      </ContextMenuPortal>
    );
  },
);

export type ContextMenuSubProps = ComponentPropsWithoutRef<typeof ContextMenuPrimitive.Sub>;

/** Owns the open state of a nested submenu. */
export function ContextMenuSub(props: ContextMenuSubProps) {
  return <ContextMenuPrimitive.Sub {...props} />;
}

export type ContextMenuShortcutProps = HTMLAttributes<HTMLSpanElement>;

/** Keyboard shortcut hint displayed at the end of a menu item. */
export const ContextMenuShortcut = forwardRef<HTMLSpanElement, ContextMenuShortcutProps>(
  function ContextMenuShortcut({ className, ...rest }, ref) {
    return <span ref={ref} className={cn(styles.shortcut, className)} {...rest} />;
  },
);

/** Compound, keyboard-accessible context menu built on Radix. */
export const ContextMenu = Object.assign(ContextMenuRoot, {
  Root: ContextMenuRoot,
  Trigger: ContextMenuTrigger,
  Portal: ContextMenuPortal,
  Content: ContextMenuContent,
  Item: ContextMenuItem,
  Label: ContextMenuLabel,
  Separator: ContextMenuSeparator,
  Group: ContextMenuGroup,
  CheckboxItem: ContextMenuCheckboxItem,
  RadioGroup: ContextMenuRadioGroup,
  RadioItem: ContextMenuRadioItem,
  Shortcut: ContextMenuShortcut,
  Sub: ContextMenuSub,
  SubTrigger: ContextMenuSubTrigger,
  SubContent: ContextMenuSubContent,
});
