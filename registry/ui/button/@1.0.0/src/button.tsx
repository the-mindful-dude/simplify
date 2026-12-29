import type { ButtonHTMLAttributes } from 'react';

import './button.css';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: ButtonVariant;
}

export function Button({ variant = 'primary', className, ...props }: ButtonProps) {
  const classes = ['sd-button', 'sd-button--' + variant, className]
    .filter(Boolean)
    .join(' ');

  return <button className={classes} {...props} />;
}
