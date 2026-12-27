'use client';

import { Command } from 'cmdk';
import { createContext, forwardRef, useCallback, useContext, useMemo, useState } from 'react';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { cn } from '../../internal/cn';
import { Icon } from '../../primitives/Icon/Icon';
import { Button } from '../../primitives/Button/Button';
import type { ButtonProps } from '../../primitives/Button/Button';
import styles from './CommandPalette.module.css';

interface CommandPaletteContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
}

type CommandDialogProps = ComponentPropsWithoutRef<typeof Command.Dialog>;

const CommandPaletteContext = createContext<CommandPaletteContextValue | null>(null);

function useCommandPaletteContext(): CommandPaletteContextValue | null {
  return useContext(CommandPaletteContext);
}

export interface CommandPaletteRootProps extends Omit<
  CommandDialogProps,
  'open' | 'onOpenChange' | 'defaultOpen' | 'label'
> {
  /** Accessible label for the command palette dialog. */
  label: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Optional trigger rendered outside the dialog but within the same context. */
  trigger?: ReactNode;
}

/** Modal command palette rooted on the cmdk dialog primitive. */
function CommandPaletteRoot({
  label,
  open,
  defaultOpen = false,
  onOpenChange,
  trigger,
  className,
  children,
  ...rest
}: CommandPaletteRootProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isControlled = open !== undefined;
  const resolvedOpen = isControlled ? open : internalOpen;

  const setOpen = useCallback(
    (next: boolean) => {
      if (!isControlled) {
        setInternalOpen(next);
      }
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange],
  );

  const context = useMemo(() => ({ open: resolvedOpen, setOpen }), [resolvedOpen, setOpen]);

  const dialogClassName = cn(styles.dialog, className);

  return (
    <CommandPaletteContext.Provider value={context}>
      {trigger}
      <Command.Dialog
        label={label}
        open={resolvedOpen}
        onOpenChange={setOpen}
        overlayClassName={styles.overlay ?? ''}
        contentClassName={styles.content ?? ''}
        {...(dialogClassName ? { className: dialogClassName } : {})}
        {...rest}
      >
        {children}
      </Command.Dialog>
    </CommandPaletteContext.Provider>
  );
}

export interface CommandPaletteTriggerProps extends Omit<ButtonProps, 'type' | 'variant'> {
  /** Opens the palette when no surrounding context controls it. */
  onOpen?: () => void;
  variant?: Exclude<ButtonProps['variant'], 'icon'>;
}

/** Button trigger for the command palette. */
export const CommandPaletteTrigger = forwardRef<HTMLButtonElement, CommandPaletteTriggerProps>(
  function CommandPaletteTrigger({ onOpen, onClick, variant = 'secondary', ...rest }, ref) {
    const context = useCommandPaletteContext();
    const buttonProps = {
      ...rest,
      variant,
    } as ButtonProps;

    return (
      <Button
        ref={ref}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={context?.open ?? undefined}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented) return;
          onOpen?.();
          context?.setOpen(true);
        }}
        {...buttonProps}
      />
    );
  },
);

export type CommandPaletteInputProps = ComponentPropsWithoutRef<typeof Command.Input>;

/** Search input for filtering command items. */
export const CommandPaletteInput = forwardRef<HTMLInputElement, CommandPaletteInputProps>(
  function CommandPaletteInput(
    { className, 'aria-label': ariaLabel = 'Search commands', ...rest },
    ref,
  ) {
    return (
      <div className={styles.inputWrap}>
        <Icon name="search" size="sm" className={styles.inputIcon ?? ''} />
        <Command.Input
          ref={ref}
          className={cn(styles.input, className)}
          aria-label={ariaLabel}
          {...rest}
        />
      </div>
    );
  },
);

export type CommandPaletteListProps = ComponentPropsWithoutRef<typeof Command.List>;

/** Scrollable results list. */
export const CommandPaletteList = forwardRef<HTMLDivElement, CommandPaletteListProps>(
  function CommandPaletteList({ className, label = 'Suggestions', ...rest }, ref) {
    return (
      <Command.List ref={ref} label={label} className={cn(styles.list, className)} {...rest} />
    );
  },
);

export type CommandPaletteGroupProps = ComponentPropsWithoutRef<typeof Command.Group>;

/** Group of related command items. */
export const CommandPaletteGroup = forwardRef<HTMLDivElement, CommandPaletteGroupProps>(
  function CommandPaletteGroup({ className, ...rest }, ref) {
    return <Command.Group ref={ref} className={cn(styles.group, className)} {...rest} />;
  },
);

export type CommandPaletteItemProps = ComponentPropsWithoutRef<typeof Command.Item>;

/** Selectable command item; selection closes the palette. */
export const CommandPaletteItem = forwardRef<HTMLDivElement, CommandPaletteItemProps>(
  function CommandPaletteItem({ className, onSelect, ...rest }, ref) {
    const context = useCommandPaletteContext();

    return (
      <Command.Item
        ref={ref}
        className={cn(styles.item, className)}
        onSelect={(value) => {
          onSelect?.(value);
          context?.setOpen(false);
        }}
        {...rest}
      />
    );
  },
);

export type CommandPaletteEmptyProps = ComponentPropsWithoutRef<typeof Command.Empty>;

/** Empty state rendered when no command matches. */
export const CommandPaletteEmpty = forwardRef<HTMLDivElement, CommandPaletteEmptyProps>(
  function CommandPaletteEmpty({ className, ...rest }, ref) {
    return <Command.Empty ref={ref} className={cn(styles.empty, className)} {...rest} />;
  },
);

export type CommandPaletteSeparatorProps = ComponentPropsWithoutRef<typeof Command.Separator>;

/** Divider between command groups. */
export const CommandPaletteSeparator = forwardRef<HTMLDivElement, CommandPaletteSeparatorProps>(
  function CommandPaletteSeparator({ className, ...rest }, ref) {
    return <Command.Separator ref={ref} className={cn(styles.separator, className)} {...rest} />;
  },
);

/** Compound command palette. */
export const CommandPalette = Object.assign(CommandPaletteRoot, {
  Root: CommandPaletteRoot,
  Trigger: CommandPaletteTrigger,
  Input: CommandPaletteInput,
  List: CommandPaletteList,
  Group: CommandPaletteGroup,
  Item: CommandPaletteItem,
  Empty: CommandPaletteEmpty,
  Separator: CommandPaletteSeparator,
});
