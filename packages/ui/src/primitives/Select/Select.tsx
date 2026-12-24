'use client';

import * as SelectPrimitive from '@radix-ui/react-select';
import { createContext, forwardRef, useContext, useId } from 'react';
import type { ComponentPropsWithoutRef, HTMLAttributes, ReactNode } from 'react';
import { cn } from '../../internal/cn';
import { Icon } from '../Icon/Icon';
import styles from './Select.module.css';

interface SelectContextValue {
  invalid: boolean;
  messageId: string;
}

const SelectContext = createContext<SelectContextValue | null>(null);

export interface SelectRootProps extends ComponentPropsWithoutRef<typeof SelectPrimitive.Root> {
  /** Marks the trigger invalid and links it to the rendered `Select.Message`. */
  invalid?: boolean;
}

/** Owns the selected value and the invalid/message relationship. */
function SelectRoot({ invalid = false, children, ...rest }: SelectRootProps) {
  const messageId = useId();

  return (
    <SelectContext.Provider value={{ invalid, messageId }}>
      <SelectPrimitive.Root {...rest}>{children}</SelectPrimitive.Root>
    </SelectContext.Provider>
  );
}

export interface SelectTriggerProps extends ComponentPropsWithoutRef<
  typeof SelectPrimitive.Trigger
> {
  children?: ReactNode;
}

/** Button that opens the option list and carries the invalid state. */
export const SelectTrigger = forwardRef<HTMLButtonElement, SelectTriggerProps>(
  function SelectTrigger(
    { className, children, 'aria-describedby': ariaDescribedBy, ...rest },
    ref,
  ) {
    const context = useContext(SelectContext);
    const invalid = context?.invalid ?? false;
    const describedBy =
      [ariaDescribedBy, invalid ? context?.messageId : undefined].filter(Boolean).join(' ') ||
      undefined;

    return (
      <SelectPrimitive.Trigger
        ref={ref}
        className={cn(styles.trigger, className)}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        data-invalid={invalid || undefined}
        {...rest}
      >
        {children}
      </SelectPrimitive.Trigger>
    );
  },
);

export type SelectValueProps = ComponentPropsWithoutRef<typeof SelectPrimitive.Value>;

/** Displays the selected item text or the placeholder. */
export const SelectValue = forwardRef<HTMLSpanElement, SelectValueProps>(
  function SelectValue(props, ref) {
    return <SelectPrimitive.Value ref={ref} {...props} />;
  },
);

export type SelectPortalProps = ComponentPropsWithoutRef<typeof SelectPrimitive.Portal>;

/** Portals select content to the document body. */
export function SelectPortal(props: SelectPortalProps) {
  return <SelectPrimitive.Portal {...props} />;
}

export type SelectViewportProps = ComponentPropsWithoutRef<typeof SelectPrimitive.Viewport>;

/** Scrollable viewport for select options. */
export const SelectViewport = forwardRef<HTMLDivElement, SelectViewportProps>(
  function SelectViewport({ className, ...rest }, ref) {
    return (
      <SelectPrimitive.Viewport ref={ref} className={cn(styles.viewport, className)} {...rest} />
    );
  },
);

export interface SelectIconProps extends Omit<
  ComponentPropsWithoutRef<typeof SelectPrimitive.Icon>,
  'children'
> {
  children?: ReactNode;
}

/** Decorative chevron rendered inside the trigger. */
export const SelectIcon = forwardRef<HTMLSpanElement, SelectIconProps>(function SelectIcon(
  { className, children, ...rest },
  ref,
) {
  return (
    <SelectPrimitive.Icon ref={ref} className={cn(styles.icon, className)} {...rest}>
      {children ?? <Icon name="chevron-down" size="sm" />}
    </SelectPrimitive.Icon>
  );
});

export type SelectContentProps = ComponentPropsWithoutRef<typeof SelectPrimitive.Content>;

/** Floating option list with a viewport, scroll buttons and token styling. */
export const SelectContent = forwardRef<HTMLDivElement, SelectContentProps>(function SelectContent(
  { className, children, position = 'popper', sideOffset = 6, ...rest },
  ref,
) {
  return (
    <SelectPortal>
      <SelectPrimitive.Content
        ref={ref}
        position={position}
        sideOffset={sideOffset}
        className={cn(styles.content, className)}
        {...rest}
      >
        <SelectPrimitive.ScrollUpButton className={styles.scrollButton}>
          <Icon name="chevron-up" size="sm" />
        </SelectPrimitive.ScrollUpButton>
        <SelectViewport>{children}</SelectViewport>
        <SelectPrimitive.ScrollDownButton className={styles.scrollButton}>
          <Icon name="chevron-down" size="sm" />
        </SelectPrimitive.ScrollDownButton>
      </SelectPrimitive.Content>
    </SelectPortal>
  );
});

export type SelectGroupProps = ComponentPropsWithoutRef<typeof SelectPrimitive.Group>;

/** Groups related options with an optional label. */
export const SelectGroup = forwardRef<HTMLDivElement, SelectGroupProps>(function SelectGroup(
  { className, ...rest },
  ref,
) {
  return <SelectPrimitive.Group ref={ref} className={cn(styles.group, className)} {...rest} />;
});

export type SelectLabelProps = ComponentPropsWithoutRef<typeof SelectPrimitive.Label>;

/** Visible label for a group of options. */
export const SelectLabel = forwardRef<HTMLDivElement, SelectLabelProps>(function SelectLabel(
  { className, ...rest },
  ref,
) {
  return <SelectPrimitive.Label ref={ref} className={cn(styles.label, className)} {...rest} />;
});

export interface SelectItemProps extends Omit<
  ComponentPropsWithoutRef<typeof SelectPrimitive.Item>,
  'children'
> {
  children?: ReactNode;
}

/** Selectable option with a built-in check indicator slot. */
export const SelectItem = forwardRef<HTMLDivElement, SelectItemProps>(function SelectItem(
  { className, children, ...rest },
  ref,
) {
  return (
    <SelectPrimitive.Item ref={ref} className={cn(styles.item, className)} {...rest}>
      <span className={styles.indicatorSlot} aria-hidden="true">
        <SelectPrimitive.ItemIndicator>
          <Icon name="check" size="sm" />
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  );
});

export type SelectItemTextProps = ComponentPropsWithoutRef<typeof SelectPrimitive.ItemText>;

/** Text label for an option, for consumers composing their own item layout. */
export const SelectItemText = forwardRef<HTMLSpanElement, SelectItemTextProps>(
  function SelectItemText(props, ref) {
    return <SelectPrimitive.ItemText ref={ref} {...props} />;
  },
);

export type SelectItemIndicatorProps = ComponentPropsWithoutRef<
  typeof SelectPrimitive.ItemIndicator
>;

/** Check indicator for consumers composing their own item layout. */
export const SelectItemIndicator = forwardRef<HTMLSpanElement, SelectItemIndicatorProps>(
  function SelectItemIndicator({ children, ...rest }, ref) {
    return (
      <SelectPrimitive.ItemIndicator ref={ref} {...rest}>
        {children ?? <Icon name="check" size="sm" />}
      </SelectPrimitive.ItemIndicator>
    );
  },
);

export type SelectSeparatorProps = ComponentPropsWithoutRef<typeof SelectPrimitive.Separator>;

/** Divider between option groups. */
export const SelectSeparator = forwardRef<HTMLDivElement, SelectSeparatorProps>(
  function SelectSeparator({ className, ...rest }, ref) {
    return (
      <SelectPrimitive.Separator ref={ref} className={cn(styles.separator, className)} {...rest} />
    );
  },
);

export type SelectScrollButtonProps = ComponentPropsWithoutRef<
  typeof SelectPrimitive.ScrollUpButton
>;

/** Scroll affordance shown when the option list overflows. */
export const SelectScrollUpButton = forwardRef<HTMLDivElement, SelectScrollButtonProps>(
  function SelectScrollUpButton({ className, ...rest }, ref) {
    return (
      <SelectPrimitive.ScrollUpButton
        ref={ref}
        className={cn(styles.scrollButton, className)}
        {...rest}
      />
    );
  },
);

/** Scroll affordance shown when the option list overflows downward. */
export const SelectScrollDownButton = forwardRef<HTMLDivElement, SelectScrollButtonProps>(
  function SelectScrollDownButton({ className, ...rest }, ref) {
    return (
      <SelectPrimitive.ScrollDownButton
        ref={ref}
        className={cn(styles.scrollButton, className)}
        {...rest}
      />
    );
  },
);

export type SelectMessageProps = HTMLAttributes<HTMLDivElement>;

/** Invalid-state message; announced as an alert and linked from the trigger. */
export const SelectMessage = forwardRef<HTMLDivElement, SelectMessageProps>(function SelectMessage(
  { className, children, ...rest },
  ref,
) {
  const context = useContext(SelectContext);
  const fallbackId = useId();

  return (
    <div
      ref={ref}
      id={context?.messageId ?? fallbackId}
      role="alert"
      className={cn(styles.message, className)}
      {...rest}
    >
      <Icon name="circle-exclamation" size="sm" />
      <span>{children}</span>
    </div>
  );
});

/** Compound select with trigger, value, option list, groups and invalid message. */
export const Select = Object.assign(SelectRoot, {
  Root: SelectRoot,
  Trigger: SelectTrigger,
  Value: SelectValue,
  Portal: SelectPortal,
  Viewport: SelectViewport,
  Icon: SelectIcon,
  Content: SelectContent,
  Group: SelectGroup,
  Label: SelectLabel,
  Item: SelectItem,
  ItemText: SelectItemText,
  ItemIndicator: SelectItemIndicator,
  Separator: SelectSeparator,
  ScrollUpButton: SelectScrollUpButton,
  ScrollDownButton: SelectScrollDownButton,
  Message: SelectMessage,
});
