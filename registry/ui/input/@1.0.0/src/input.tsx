import type { InputHTMLAttributes } from 'react';

import './input.css';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {}

export function Input({ className, ...props }: InputProps) {
  const classes = ['sd-input', className].filter(Boolean).join(' ');
  return <input className={classes} {...props} />;
}
