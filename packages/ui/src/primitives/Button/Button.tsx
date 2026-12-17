'use client';

import { Slot, Slottable } from '@radix-ui/react-slot';
import { forwardRef } from 'react';
import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import { Spinner } from '../Spinner/Spinner';
import { cn } from '../../internal/cn';
import responsiveStyles from '../../internal/responsive.module.css';
import { visibilityAttributes } from '../../internal/responsive';
import type { ResponsiveVisibilityProps } from '../../internal/responsive';
import styles from './Button.module.css';

export type ButtonVariant =
  'primary' | 'secondary' | 'ghost' | 'outline' | 'destructive' | 'link' | 'icon';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'cta';

interface ButtonBaseProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'>, ResponsiveVisibilityProps {
  size?: ButtonSize;
  /** Disables interaction and shows the loading indicator. */
  loading?: boolean;
  /** Accessible name for the loading indicator. */
  loadingLabel?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  fullWidth?: boolean;
  /** Render the child element instead of a `button`, forwarding all props to it. */
  asChild?: boolean;
  children?: ReactNode;
}

/**
 * The `icon` variant is icon-only, so it must carry an explicit accessible
 * name. Every other variant derives its name from its visible children.
 */
export type ButtonProps = Omit<ButtonBaseProps, 'variant'> &
  (
    | {
        variant?: Exclude<ButtonVariant, 'icon'>;
        label?: string;
      }
    | {
        variant: 'icon';
        label: string;
      }
  );

/** A token-driven action control with loading, slot and `asChild` support. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading = false,
    loadingLabel = 'Loading',
    leading,
    trailing,
    fullWidth = false,
    asChild = false,
    className,
    children,
    label,
    disabled = false,
    type = 'button',
    hiddenBelow,
    hiddenAbove,
    collapsedBelow,
    ...rest
  },
  ref,
) {
  const isDisabled = disabled || loading;
  const classes = cn(
    styles.root,
    styles[variant],
    styles[size],
    fullWidth && styles.fullWidth,
    responsiveStyles.root,
    className,
  );
  const attributes = {
    'data-variant': variant,
    'data-size': size,
    'data-loading': loading || undefined,
    'data-disabled': isDisabled || undefined,
    ...visibilityAttributes({ hiddenBelow, hiddenAbove, collapsedBelow }),
  };

  if (process.env['NODE_ENV'] !== 'production' && variant === 'icon' && !label) {
    console.warn(
      '[Button] The "icon" variant requires a `label` prop so the control has an accessible name.',
    );
  }

  /** Compose the visual slots around the label supplied by the rendered element. */
  const renderContent = (content: ReactNode) => (
    <>
      {loading ? (
        <Spinner size="sm" label={loadingLabel} />
      ) : leading ? (
        <span className={styles.slot} aria-hidden="true">
          {leading}
        </span>
      ) : null}
      <span className={styles.label}>{content}</span>
      {!loading && trailing ? (
        <span className={styles.slot} aria-hidden="true">
          {trailing}
        </span>
      ) : null}
    </>
  );

  if (asChild) {
    const { onClick, onKeyDown, tabIndex, ...slotRest } = rest;

    return (
      <Slot
        ref={ref as Ref<HTMLElement>}
        className={classes}
        aria-busy={loading || undefined}
        aria-disabled={isDisabled || undefined}
        aria-label={label}
        tabIndex={isDisabled ? -1 : tabIndex}
        onClick={(event: React.MouseEvent<HTMLElement>) => {
          if (isDisabled) {
            event.preventDefault();
            event.stopPropagation();
            return;
          }
          onClick?.(event as never);
        }}
        onKeyDown={(event: React.KeyboardEvent<HTMLElement>) => {
          if (isDisabled && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            event.stopPropagation();
            return;
          }
          onKeyDown?.(event as never);
        }}
        {...attributes}
        {...slotRest}
      >
        <Slottable child={children}>{renderContent}</Slottable>
      </Slot>
    );
  }

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      className={classes}
      aria-busy={loading || undefined}
      aria-label={label}
      {...attributes}
      {...rest}
    >
      {renderContent(children)}
    </button>
  );
});
