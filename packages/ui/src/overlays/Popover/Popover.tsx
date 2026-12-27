'use client';

import * as PopoverPrimitive from '@radix-ui/react-popover';
import { forwardRef } from 'react';
import type { ComponentPropsWithoutRef } from 'react';
import { cn } from '../../internal/cn';
import styles from './Popover.module.css';

export type PopoverRootProps = ComponentPropsWithoutRef<typeof PopoverPrimitive.Root>;

/** Owns the open state of a popover. */
function PopoverRoot(props: PopoverRootProps) {
  return <PopoverPrimitive.Root {...props} />;
}

export type PopoverTriggerProps = ComponentPropsWithoutRef<typeof PopoverPrimitive.Trigger>;

/** Element that opens the popover. */
export const PopoverTrigger = forwardRef<HTMLButtonElement, PopoverTriggerProps>(
  function PopoverTrigger({ className, ...rest }, ref) {
    return (
      <PopoverPrimitive.Trigger ref={ref} className={cn(styles.trigger, className)} {...rest} />
    );
  },
);

export type PopoverAnchorProps = ComponentPropsWithoutRef<typeof PopoverPrimitive.Anchor>;

/** Optional anchor that positions the popover independently of the trigger. */
export const PopoverAnchor = forwardRef<HTMLDivElement, PopoverAnchorProps>(function PopoverAnchor(
  { className, ...rest },
  ref,
) {
  return <PopoverPrimitive.Anchor ref={ref} className={cn(styles.anchor, className)} {...rest} />;
});

export type PopoverPortalProps = ComponentPropsWithoutRef<typeof PopoverPrimitive.Portal>;

/** Portals popover content to the document body. */
export function PopoverPortal(props: PopoverPortalProps) {
  return <PopoverPrimitive.Portal {...props} />;
}

type PopoverAccessibleName =
  | { 'aria-label': string; 'aria-labelledby'?: never }
  | { 'aria-labelledby': string; 'aria-label'?: never };

export type PopoverContentProps = Omit<
  ComponentPropsWithoutRef<typeof PopoverPrimitive.Content>,
  'aria-label' | 'aria-labelledby'
> &
  PopoverAccessibleName;

/** Floating surface; requires an accessible name through label or labelledby. */
export const PopoverContent = forwardRef<HTMLDivElement, PopoverContentProps>(
  function PopoverContent({ className, children, sideOffset = 6, align = 'start', ...rest }, ref) {
    return (
      <PopoverPortal>
        <PopoverPrimitive.Content
          ref={ref}
          sideOffset={sideOffset}
          align={align}
          className={cn(styles.content, className)}
          {...rest}
        >
          {children}
        </PopoverPrimitive.Content>
      </PopoverPortal>
    );
  },
);

export type PopoverArrowProps = ComponentPropsWithoutRef<typeof PopoverPrimitive.Arrow>;

/** Optional pointer connecting the popover to its trigger. */
export const PopoverArrow = forwardRef<SVGSVGElement, PopoverArrowProps>(function PopoverArrow(
  { className, ...rest },
  ref,
) {
  return <PopoverPrimitive.Arrow ref={ref} className={cn(styles.arrow, className)} {...rest} />;
});

export type PopoverCloseProps = ComponentPropsWithoutRef<typeof PopoverPrimitive.Close>;

/** Element that dismisses the popover. */
export const PopoverClose = forwardRef<HTMLButtonElement, PopoverCloseProps>(function PopoverClose(
  { className, ...rest },
  ref,
) {
  return <PopoverPrimitive.Close ref={ref} className={cn(styles.close, className)} {...rest} />;
});

/** Compound popover with root, trigger, anchored content and close. */
export const Popover = Object.assign(PopoverRoot, {
  Root: PopoverRoot,
  Trigger: PopoverTrigger,
  Anchor: PopoverAnchor,
  Portal: PopoverPortal,
  Content: PopoverContent,
  Arrow: PopoverArrow,
  Close: PopoverClose,
});
