'use client';

import * as DialogPrimitive from '@radix-ui/react-dialog';
import { forwardRef } from 'react';
import type { ComponentPropsWithoutRef, HTMLAttributes } from 'react';
import { cn } from '../../internal/cn';
import { Icon } from '../../primitives/Icon/Icon';
import {
  DialogClose,
  DialogDescription,
  DialogOverlay,
  DialogTitle,
  DialogTrigger,
} from '../Dialog/Dialog';
import type {
  DialogCloseProps,
  DialogDescriptionProps,
  DialogTitleProps,
  DialogTriggerProps,
} from '../Dialog/Dialog';
import styles from './Drawer.module.css';

export type DrawerRootProps = ComponentPropsWithoutRef<typeof DialogPrimitive.Root>;

/** Owns the open state of a drawer. Reuses the dialog focus-trap model. */
function DrawerRoot(props: DrawerRootProps) {
  return <DialogPrimitive.Root {...props} />;
}

export type DrawerTriggerProps = DialogTriggerProps;

/** Element that opens the drawer. */
export const DrawerTrigger = DialogTrigger;

export type DrawerOverlayProps = ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>;

/** Dimmed backdrop shared with the dialog primitive. */
export const DrawerOverlay = DialogOverlay;

export type DrawerPortalProps = ComponentPropsWithoutRef<typeof DialogPrimitive.Portal>;

/** Portals drawer content to the document body. */
export function DrawerPortal(props: DrawerPortalProps) {
  return <DialogPrimitive.Portal {...props} />;
}

export type DrawerSide = 'left' | 'right' | 'bottom';

export interface DrawerContentProps extends ComponentPropsWithoutRef<
  typeof DialogPrimitive.Content
> {
  side?: DrawerSide;
  /** Show the built-in accessible close button. */
  showClose?: boolean;
}

/** Edge-anchored panel with a focus trap, Escape-to-close and scroll handling. */
export const DrawerContent = forwardRef<HTMLDivElement, DrawerContentProps>(function DrawerContent(
  { side = 'right', showClose = true, className, children, ...rest },
  ref,
) {
  return (
    <DrawerPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        ref={ref}
        data-side={side}
        className={cn(styles.content, styles[side], className)}
        {...rest}
      >
        {children}
        {showClose ? (
          <DialogClose className={styles.close} aria-label="Close drawer">
            <Icon name="x" size="sm" />
          </DialogClose>
        ) : null}
      </DialogPrimitive.Content>
    </DrawerPortal>
  );
});

export type DrawerSectionProps = HTMLAttributes<HTMLDivElement>;

/** Drawer heading area. */
export const DrawerHeader = forwardRef<HTMLDivElement, DrawerSectionProps>(function DrawerHeader(
  { className, ...rest },
  ref,
) {
  return <div ref={ref} className={cn(styles.header, className)} {...rest} />;
});

/** Scrollable drawer body. */
export const DrawerBody = forwardRef<HTMLDivElement, DrawerSectionProps>(function DrawerBody(
  { className, ...rest },
  ref,
) {
  return <div ref={ref} className={cn(styles.body, className)} {...rest} />;
});

/** Drawer action area. */
export const DrawerFooter = forwardRef<HTMLDivElement, DrawerSectionProps>(function DrawerFooter(
  { className, ...rest },
  ref,
) {
  return <div ref={ref} className={cn(styles.footer, className)} {...rest} />;
});

export type DrawerTitleProps = DialogTitleProps;

/** Accessible drawer name. */
export const DrawerTitle = DialogTitle;

export type DrawerDescriptionProps = DialogDescriptionProps;

/** Optional description linked to the drawer. */
export const DrawerDescription = DialogDescription;

export type DrawerCloseProps = DialogCloseProps;

/** Element that dismisses the drawer. */
export const DrawerClose = DialogClose;

/** Compound edge drawer built on the dialog primitive. */
export const Drawer = Object.assign(DrawerRoot, {
  Root: DrawerRoot,
  Trigger: DrawerTrigger,
  Portal: DrawerPortal,
  Overlay: DrawerOverlay,
  Content: DrawerContent,
  Header: DrawerHeader,
  Body: DrawerBody,
  Footer: DrawerFooter,
  Title: DrawerTitle,
  Description: DrawerDescription,
  Close: DrawerClose,
});
