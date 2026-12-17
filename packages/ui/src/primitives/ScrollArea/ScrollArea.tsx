'use client';

import * as ScrollAreaPrimitive from '@radix-ui/react-scroll-area';
import { forwardRef } from 'react';
import type { ComponentPropsWithoutRef } from 'react';
import { cn } from '../../internal/cn';
import styles from './ScrollArea.module.css';

export type ScrollAreaRootProps = ComponentPropsWithoutRef<typeof ScrollAreaPrimitive.Root>;

/** Clipping container for a custom, token-styled scroll area. */
export const ScrollAreaRoot = forwardRef<HTMLDivElement, ScrollAreaRootProps>(
  function ScrollAreaRoot({ className, ...rest }, ref) {
    return <ScrollAreaPrimitive.Root ref={ref} className={cn(styles.root, className)} {...rest} />;
  },
);

export type ScrollAreaViewportProps = ComponentPropsWithoutRef<typeof ScrollAreaPrimitive.Viewport>;

/** Scrollable viewport. Give it an accessible label when it is its own region. */
export const ScrollAreaViewport = forwardRef<HTMLDivElement, ScrollAreaViewportProps>(
  function ScrollAreaViewport({ className, ...rest }, ref) {
    return (
      <ScrollAreaPrimitive.Viewport
        ref={ref}
        className={cn(styles.viewport, className)}
        {...rest}
      />
    );
  },
);

export type ScrollAreaScrollbarProps = ComponentPropsWithoutRef<
  typeof ScrollAreaPrimitive.Scrollbar
>;

/** Custom scrollbar track for either axis. */
export const ScrollAreaScrollbar = forwardRef<HTMLDivElement, ScrollAreaScrollbarProps>(
  function ScrollAreaScrollbar({ className, orientation = 'vertical', ...rest }, ref) {
    return (
      <ScrollAreaPrimitive.Scrollbar
        ref={ref}
        orientation={orientation}
        className={cn(
          styles.scrollbar,
          orientation === 'horizontal' ? styles.horizontal : styles.vertical,
          className,
        )}
        {...rest}
      />
    );
  },
);

export type ScrollAreaThumbProps = ComponentPropsWithoutRef<typeof ScrollAreaPrimitive.Thumb>;

/** Draggable scrollbar thumb. */
export const ScrollAreaThumb = forwardRef<HTMLDivElement, ScrollAreaThumbProps>(
  function ScrollAreaThumb({ className, ...rest }, ref) {
    return (
      <ScrollAreaPrimitive.Thumb ref={ref} className={cn(styles.thumb, className)} {...rest} />
    );
  },
);

export type ScrollAreaCornerProps = ComponentPropsWithoutRef<typeof ScrollAreaPrimitive.Corner>;

/** Fills the intersection when both scrollbars are visible. */
export const ScrollAreaCorner = forwardRef<HTMLDivElement, ScrollAreaCornerProps>(
  function ScrollAreaCorner({ className, ...rest }, ref) {
    return (
      <ScrollAreaPrimitive.Corner ref={ref} className={cn(styles.corner, className)} {...rest} />
    );
  },
);

/** Compound scroll area with a custom scrollbar. */
export const ScrollArea = Object.assign(ScrollAreaRoot, {
  Root: ScrollAreaRoot,
  Viewport: ScrollAreaViewport,
  Scrollbar: ScrollAreaScrollbar,
  Thumb: ScrollAreaThumb,
  Corner: ScrollAreaCorner,
});
