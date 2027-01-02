'use client';

import { useEffect, useRef } from 'react';

import styles from './auth-background.module.css';

export function AuthBackground() {
  const background = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function trackPointer(event: PointerEvent) {
      background.current?.style.setProperty(
        '--pointer-x',
        `${(event.clientX / window.innerWidth) * 100}%`,
      );
      background.current?.style.setProperty(
        '--pointer-y',
        `${(event.clientY / window.innerHeight) * 100}%`,
      );
    }

    window.addEventListener('pointermove', trackPointer, { passive: true });
    return () => window.removeEventListener('pointermove', trackPointer);
  }, []);

  return <div aria-hidden="true" className={styles.ambient} ref={background} />;
}
