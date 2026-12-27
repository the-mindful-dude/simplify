'use client';

import * as ToastPrimitive from '@radix-ui/react-toast';
import { forwardRef } from 'react';
import type { ComponentPropsWithoutRef } from 'react';
import { cn } from '../../internal/cn';
import { Icon } from '../../primitives/Icon/Icon';
import type { IconName } from '../../primitives/Icon/Icon';
import styles from './Toast.module.css';

export type ToastTone = 'info' | 'success' | 'warning' | 'danger';

const toneIcon: Record<ToastTone, IconName> = {
  info: 'info',
  success: 'circle-check',
  warning: 'triangle-exclamation',
  danger: 'circle-x',
};

export type ToastProviderProps = ComponentPropsWithoutRef<typeof ToastPrimitive.Provider>;

/** Owns the toast queue; mount one provider near the application root. */
export function ToastProvider({ swipeDirection = 'right', ...rest }: ToastProviderProps) {
  return <ToastPrimitive.Provider swipeDirection={swipeDirection} {...rest} />;
}

export type ToastViewportProps = ComponentPropsWithoutRef<typeof ToastPrimitive.Viewport>;

/** Fixed region that lays out active toasts. */
export const ToastViewport = forwardRef<HTMLOListElement, ToastViewportProps>(
  function ToastViewport({ className, ...rest }, ref) {
    return (
      <ToastPrimitive.Viewport ref={ref} className={cn(styles.viewport, className)} {...rest} />
    );
  },
);

export type ToastRootProps = ComponentPropsWithoutRef<typeof ToastPrimitive.Root> & {
  /** Visual/status tone. Defaults to `info`. */
  tone?: ToastTone;
};

/** A single toast notification. */
export const ToastRoot = forwardRef<HTMLLIElement, ToastRootProps>(function ToastRoot(
  { className, tone = 'info', children, ...rest },
  ref,
) {
  return (
    <ToastPrimitive.Root
      ref={ref}
      className={cn(styles.root, className)}
      data-tone={tone}
      {...rest}
    >
      <span className={styles.icon} data-tone={tone} aria-hidden="true">
        <Icon name={toneIcon[tone]} size="sm" />
      </span>
      {children}
    </ToastPrimitive.Root>
  );
});

export type ToastTitleProps = ComponentPropsWithoutRef<typeof ToastPrimitive.Title>;

/** Toast heading announced with the notification. */
export const ToastTitle = forwardRef<HTMLDivElement, ToastTitleProps>(function ToastTitle(
  { className, ...rest },
  ref,
) {
  return <ToastPrimitive.Title ref={ref} className={cn(styles.title, className)} {...rest} />;
});

export type ToastDescriptionProps = ComponentPropsWithoutRef<typeof ToastPrimitive.Description>;

/** Supporting toast copy. */
export const ToastDescription = forwardRef<HTMLDivElement, ToastDescriptionProps>(
  function ToastDescription({ className, ...rest }, ref) {
    return (
      <ToastPrimitive.Description
        ref={ref}
        className={cn(styles.description, className)}
        {...rest}
      />
    );
  },
);

export type ToastActionProps = ComponentPropsWithoutRef<typeof ToastPrimitive.Action>;

/** Inline action offered by a toast. */
export const ToastAction = forwardRef<HTMLButtonElement, ToastActionProps>(function ToastAction(
  { className, ...rest },
  ref,
) {
  return <ToastPrimitive.Action ref={ref} className={cn(styles.action, className)} {...rest} />;
});

export type ToastCloseProps = ComponentPropsWithoutRef<typeof ToastPrimitive.Close>;

/** Dismisses the toast. */
export const ToastClose = forwardRef<HTMLButtonElement, ToastCloseProps>(function ToastClose(
  { className, children, ...rest },
  ref,
) {
  return (
    <ToastPrimitive.Close
      ref={ref}
      className={cn(styles.close, className)}
      aria-label="Dismiss notification"
      {...rest}
    >
      {children ?? <Icon name="x" size="sm" />}
    </ToastPrimitive.Close>
  );
});

/** Compound toast provider, viewport, root and content parts. */
export const Toast = Object.assign(ToastRoot, {
  Provider: ToastProvider,
  Viewport: ToastViewport,
  Root: ToastRoot,
  Title: ToastTitle,
  Description: ToastDescription,
  Action: ToastAction,
  Close: ToastClose,
});
