'use client';

import * as CollapsiblePrimitive from '@radix-ui/react-collapsible';
import { forwardRef } from 'react';
import type { ComponentPropsWithoutRef } from 'react';
import { cn } from '../../internal/cn';
import styles from './Collapsible.module.css';

export type CollapsibleRootProps = ComponentPropsWithoutRef<typeof CollapsiblePrimitive.Root>;

/** Owns the expanded state of a collapsible region. */
export const CollapsibleRoot = forwardRef<HTMLDivElement, CollapsibleRootProps>(
  function CollapsibleRoot({ className, ...rest }, ref) {
    return <CollapsiblePrimitive.Root ref={ref} className={cn(styles.root, className)} {...rest} />;
  },
);

export type CollapsibleTriggerProps = ComponentPropsWithoutRef<typeof CollapsiblePrimitive.Trigger>;

/** Control that toggles the collapsible region. */
export const CollapsibleTrigger = forwardRef<HTMLButtonElement, CollapsibleTriggerProps>(
  function CollapsibleTrigger({ className, ...rest }, ref) {
    return (
      <CollapsiblePrimitive.Trigger ref={ref} className={cn(styles.trigger, className)} {...rest} />
    );
  },
);

export type CollapsibleContentProps = ComponentPropsWithoutRef<typeof CollapsiblePrimitive.Content>;

/** Region revealed while the collapsible is expanded. */
export const CollapsibleContent = forwardRef<HTMLDivElement, CollapsibleContentProps>(
  function CollapsibleContent({ className, ...rest }, ref) {
    return (
      <CollapsiblePrimitive.Content ref={ref} className={cn(styles.content, className)} {...rest} />
    );
  },
);

/** Compound disclosure built on the Radix Collapsible primitive. */
export const Collapsible = Object.assign(CollapsibleRoot, {
  Root: CollapsibleRoot,
  Trigger: CollapsibleTrigger,
  Content: CollapsibleContent,
});
