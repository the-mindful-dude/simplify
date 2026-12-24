import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { Button } from '../../primitives/Button/Button';
import { Link as PublicLink, NavLink as PublicNavLink } from '../../index';
import { Link, NavLink } from './Link';

const buttonCss = readFileSync(
  resolve(process.cwd(), 'src/primitives/Button/Button.module.css'),
  'utf8',
);
const linkCss = readFileSync(resolve(process.cwd(), 'src/navigation/Link/Link.module.css'), 'utf8');

/** Give CSS-module classes stable names and expose pseudo-classes as test attributes. */
function testStylesheet(css: string, prefix: string): string {
  return css
    .replace(/\.([A-Za-z_][\w-]*)/g, (_, name: string) => `.${prefix}-${name}`)
    .replaceAll(':hover', '[data-test-hover]')
    .replaceAll(':focus-visible', '[data-test-focus]')
    .replaceAll('var(--sd-color-border-focus)', 'rgb(1, 2, 3)')
    .replaceAll('var(--sd-focus-width)', '2px')
    .replaceAll('var(--sd-focus-offset)', '2px');
}

/** Inject Button CSS before Link CSS: the equal-specificity order from UI-002. */
function applyStylesheets(): () => void {
  const style = document.createElement('style');
  style.textContent = `${testStylesheet(buttonCss, 'sd-button')}\n${testStylesheet(linkCss, 'sd-link')}`;
  document.head.appendChild(style);
  return () => style.remove();
}

let removeStylesheets: (() => void) | undefined;

afterEach(() => {
  cleanup();
  removeStylesheets?.();
  removeStylesheets = undefined;
});

describe('Link', () => {
  it('is available from the public UI entry point', () => {
    expect(PublicLink).toBe(Link);
    expect(PublicNavLink).toBe(NavLink);
  });

  it('renders an accessible anchor with the supplied href', () => {
    render(<Link href="/registry">Browse assets</Link>);

    const link = screen.getByRole('link', { name: 'Browse assets' });
    expect(link.tagName).toBe('A');
    expect(link).toHaveAttribute('href', '/registry');
  });

  it('forwards its ref, className and native anchor attributes', () => {
    const ref = createRef<HTMLAnchorElement>();
    render(
      <Link ref={ref} href="#main" className="skip-link" aria-label="Skip to content">
        Skip
      </Link>,
    );

    const link = screen.getByRole('link', { name: 'Skip to content' });
    expect(ref.current).toBe(link);
    expect(link).toHaveClass('skip-link');
    expect(link).toHaveAttribute('href', '#main');
  });

  it('composes with a single child through asChild without losing anchor semantics', () => {
    render(
      <Link asChild href="/docs">
        <a>Docs</a>
      </Link>,
    );

    const link = screen.getByRole('link', { name: 'Docs' });
    expect(link).toHaveAttribute('href', '/docs');
  });
});

describe('NavLink', () => {
  it('marks the current destination and forwards ref, className and href', () => {
    const ref = createRef<HTMLAnchorElement>();
    render(
      <NavLink ref={ref} href="/registry" active className="current-nav">
        Registry
      </NavLink>,
    );

    const link = screen.getByRole('link', { name: 'Registry' });
    expect(link.tagName).toBe('A');
    expect(link).toHaveAttribute('href', '/registry');
    expect(link).toHaveAttribute('aria-current', 'page');
    expect(link).toHaveAttribute('data-active', 'true');
    expect(link).toHaveClass('current-nav');
    expect(ref.current).toBe(link);
  });

  it('does not claim current state when inactive and preserves an explicit aria-current', () => {
    const { rerender } = render(<NavLink href="/docs">Docs</NavLink>);
    const link = screen.getByRole('link', { name: 'Docs' });
    expect(link).not.toHaveAttribute('aria-current');
    expect(link).not.toHaveAttribute('data-active');

    rerender(
      <NavLink href="/docs" active aria-current="step">
        Docs
      </NavLink>,
    );
    expect(link).toHaveAttribute('aria-current', 'step');
    expect(link).toHaveAttribute('data-active', 'true');
  });
});

describe('Link and Button composition (UI-002)', () => {
  it('keeps Button primary foreground and typography when Link is composed into it', () => {
    removeStylesheets = applyStylesheets();
    render(
      <Button
        asChild
        variant="primary"
        size="lg"
        className="sd-button-root sd-button-primary sd-button-lg"
      >
        <Link href="#browse" className="sd-link-root">
          Browse assets
        </Link>
      </Button>,
    );

    const link = screen.getByRole('link', { name: 'Browse assets' });
    expect(link).toHaveAttribute('data-variant', 'primary');
    expect(window.getComputedStyle(link).color).toBe('var(--sd-color-foreground-on-accent)');
    expect(window.getComputedStyle(link).fontSize).toBe('var(--sd-font-size-md)');
    expect(window.getComputedStyle(link).lineHeight).toBe('var(--sd-font-leading-tight)');
  });

  it.each([
    ['primary', 'var(--sd-color-foreground-on-accent)', 'var(--sd-color-foreground-on-accent)'],
    ['secondary', 'var(--sd-color-foreground)', 'var(--sd-color-foreground)'],
    ['ghost', 'var(--sd-color-foreground-muted)', 'var(--sd-color-foreground)'],
    ['outline', 'var(--sd-color-foreground)', 'var(--sd-color-foreground)'],
    ['destructive', 'var(--sd-color-foreground-on-accent)', 'var(--sd-color-foreground)'],
  ] as const)('keeps the %s variant text color at rest and on hover', (variant, color, hover) => {
    removeStylesheets = applyStylesheets();
    render(
      <Button asChild variant={variant} className={`sd-button-root sd-button-${variant}`}>
        <Link href="#browse" className="sd-link-root">
          {variant}
        </Link>
      </Button>,
    );

    const link = screen.getByRole('link', { name: variant });
    expect(window.getComputedStyle(link).color).toBe(color);
    expect(window.getComputedStyle(link).textDecoration).not.toContain('underline');
    link.setAttribute('data-test-hover', '');
    expect(window.getComputedStyle(link).color).toBe(hover);
    expect(window.getComputedStyle(link).textDecoration).not.toContain('underline');
  });

  it('still styles a standalone Link as an accent link with token focus and hover', () => {
    removeStylesheets = applyStylesheets();
    render(
      <Link href="/docs" className="sd-link-root">
        Docs
      </Link>,
    );

    const link = screen.getByRole('link', { name: 'Docs' });
    expect(link.tagName).toBe('A');
    expect(link).toHaveAttribute('href', '/docs');
    const resting = window.getComputedStyle(link);
    expect(resting.color).toBe('var(--sd-color-accent)');
    expect(resting.textDecoration).toBe('none');

    link.setAttribute('data-test-hover', '');
    const hovered = window.getComputedStyle(link);
    expect(hovered.color).toBe('var(--sd-color-accent-hover)');
    expect(hovered.textDecoration).toContain('underline');

    link.setAttribute('data-test-focus', '');
    expect(window.getComputedStyle(link).outline).toBe('2px solid rgb(1, 2, 3)');
  });

  it('still styles standalone NavLink muted, active and focus states', () => {
    removeStylesheets = applyStylesheets();
    const { rerender } = render(
      <NavLink href="/docs" className="sd-link-root sd-link-nav">
        Docs
      </NavLink>,
    );

    const link = screen.getByRole('link', { name: 'Docs' });
    expect(window.getComputedStyle(link).color).toBe('var(--sd-color-foreground-muted)');
    link.setAttribute('data-test-focus', '');
    expect(window.getComputedStyle(link).outline).toBe('2px solid rgb(1, 2, 3)');

    rerender(
      <NavLink href="/docs" active className="sd-link-root sd-link-nav">
        Docs
      </NavLink>,
    );
    expect(link).toHaveAttribute('aria-current', 'page');
    expect(window.getComputedStyle(link).color).toBe('var(--sd-color-foreground)');
    expect(window.getComputedStyle(link).textDecoration).toContain('underline');
  });
});
