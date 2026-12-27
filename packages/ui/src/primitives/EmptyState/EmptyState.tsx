import { forwardRef } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '../../internal/cn';
import styles from './EmptyState.module.css';

export type EmptyStateRootProps = HTMLAttributes<HTMLDivElement>;

/** Centered placeholder shown when a collection or view has no content. */
export const EmptyStateRoot = forwardRef<HTMLDivElement, EmptyStateRootProps>(
  function EmptyStateRoot({ className, ...rest }, ref) {
    return <div ref={ref} className={cn(styles.root, className)} {...rest} />;
  },
);

export interface EmptyStateIconProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
}

/** Decorative glyph container. Pass an `Icon` with a label when the glyph conveys meaning. */
export const EmptyStateIcon = forwardRef<HTMLDivElement, EmptyStateIconProps>(
  function EmptyStateIcon({ className, ...rest }, ref) {
    const hasAccessibleName = Boolean(
      rest['aria-label'] || rest['aria-labelledby'] || (rest.role && rest.role !== 'presentation'),
    );
    return (
      <div
        ref={ref}
        aria-hidden={hasAccessibleName ? undefined : true}
        className={cn(styles.icon, className)}
        {...rest}
      />
    );
  },
);

export type EmptyStateTitleProps = HTMLAttributes<HTMLHeadingElement>;

/** Short heading describing the empty state. */
export const EmptyStateTitle = forwardRef<HTMLHeadingElement, EmptyStateTitleProps>(
  function EmptyStateTitle({ className, ...rest }, ref) {
    return <h2 ref={ref} className={cn(styles.title, className)} {...rest} />;
  },
);

export type EmptyStateDescriptionProps = HTMLAttributes<HTMLParagraphElement>;

/** Supporting copy that explains what the user can do next. */
export const EmptyStateDescription = forwardRef<HTMLParagraphElement, EmptyStateDescriptionProps>(
  function EmptyStateDescription({ className, ...rest }, ref) {
    return <p ref={ref} className={cn(styles.description, className)} {...rest} />;
  },
);

export type EmptyStateActionsProps = HTMLAttributes<HTMLDivElement>;

/** Row of actions offered by the empty state. */
export const EmptyStateActions = forwardRef<HTMLDivElement, EmptyStateActionsProps>(
  function EmptyStateActions({ className, ...rest }, ref) {
    return <div ref={ref} className={cn(styles.actions, className)} {...rest} />;
  },
);

/** Compound empty state with an icon, title, description and actions. */
export const EmptyState = Object.assign(EmptyStateRoot, {
  Root: EmptyStateRoot,
  Icon: EmptyStateIcon,
  Title: EmptyStateTitle,
  Description: EmptyStateDescription,
  Actions: EmptyStateActions,
});
