import type { LucideProps } from 'lucide-react';
import { forwardRef } from 'react';
import { cn } from '../../internal/cn';
import { icons } from './icons';
import styles from './Icon.module.css';

/** The curated glyph names available through {@link icons}. */
export type IconName = keyof typeof icons;

export type IconSize = 'sm' | 'md' | 'lg';

export interface IconProps extends Omit<LucideProps, 'size'> {
  /** A glyph from the design system allow-list. */
  name: IconName;
  /** Maps to the 16, 20 or 24 pixel icon tokens. */
  size?: IconSize;
  /**
   * Accessible name. When omitted the icon is decorative and hidden from
   * assistive technology. Never rely on an icon alone to convey meaning.
   */
  label?: string;
  className?: string;
}

/** Renders a curated Lucide glyph using semantic sizing tokens. */
export const Icon = forwardRef<SVGSVGElement, IconProps>(function Icon(
  { name, size = 'md', label, className, ...rest },
  ref,
) {
  const Glyph = icons[name];

  if (!Glyph) {
    return null;
  }

  return (
    <Glyph
      ref={ref}
      className={cn(styles.root, styles[size], className)}
      role={label ? 'img' : undefined}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      data-size={size}
      focusable="false"
      {...rest}
    />
  );
});
