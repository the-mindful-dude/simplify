import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import source from '../src/source/tokens.json';
import {
  breakpoints,
  colors,
  controls,
  cssVariables,
  focus,
  icons,
  layout,
  opacity,
  tokenCss,
  tokens,
} from '../src/index';

const generatedCss = readFileSync(new URL('../src/outputs/tokens.css', import.meta.url), 'utf8');

describe('canonical token source', () => {
  it('exposes every source value as a namespaced CSS custom property', () => {
    const expected = new Map<string, string>();

    for (const [group, values] of Object.entries(source)) {
      for (const [key, value] of Object.entries(values)) {
        const segment = key.replace(/([A-Z])/g, '-$1').toLowerCase();
        expected.set(`--sd-${group.replace(/([A-Z])/g, '-$1').toLowerCase()}-${segment}`, value);
      }
    }

    expect(Object.keys(cssVariables)).toHaveLength(expected.size);
    for (const [name, value] of expected) {
      expect(cssVariables[name]).toBe(value);
      expect(generatedCss).toContain(`${name}: ${value};`);
    }
  });

  it('keeps the generated stylesheet identical to the exported CSS string', () => {
    expect(generatedCss).toBe(tokenCss);
  });

  it('keeps the generated TypeScript exports identical to the canonical source', () => {
    expect(tokens).toEqual(source);
    expect(colors).toEqual(source.color);
    expect(layout).toEqual(source.layout);
    expect(opacity).toEqual(source.opacity);
    expect(controls).toEqual(source.control);
    expect(icons).toEqual(source.icon);
    expect(focus).toEqual(source.focus);
  });

  it('defines only the canonical token groups', () => {
    expect(Object.keys(source)).toEqual([
      'color',
      'radius',
      'spacing',
      'font',
      'motion',
      'zIndex',
      'breakpoint',
      'layout',
      'opacity',
      'control',
      'icon',
      'focus',
    ]);
  });

  it('emits the required F2 custom properties', () => {
    const required = [
      '--sd-color-surface-inset',
      '--sd-color-border-subtle',
      '--sd-color-border-strong',
      '--sd-color-border-focus',
      '--sd-color-accent-pressed',
      '--sd-layout-sidebar-expanded',
      '--sd-layout-sidebar-collapsed',
      '--sd-layout-content-max',
      '--sd-layout-topbar-height',
      '--sd-opacity-disabled',
      '--sd-opacity-scrim',
      '--sd-control-size-sm',
      '--sd-control-size-md',
      '--sd-control-size-lg',
      '--sd-control-size-cta',
      '--sd-icon-size-16',
      '--sd-icon-size-20',
      '--sd-icon-size-24',
      '--sd-focus-width',
      '--sd-focus-offset',
    ];

    for (const name of required) {
      expect(cssVariables[name], name).toBeDefined();
      expect(generatedCss, name).toContain(`${name}:`);
    }
  });

  it('defines the approved F2 geometry and state groups', () => {
    expect(layout).toEqual({
      sidebarExpanded: '15rem',
      sidebarCollapsed: '3.5rem',
      contentMax: '76rem',
      topbarHeight: '3.5rem',
    });
    expect(opacity).toEqual({ disabled: '0.55', scrim: '0.6' });
    expect(controls).toEqual({
      sizeSm: '2rem',
      sizeMd: '2.5rem',
      sizeLg: '3rem',
      sizeCta: '3.25rem',
    });
    expect(icons).toEqual({ 'size-16': '1rem', 'size-20': '1.25rem', 'size-24': '1.5rem' });
    expect(focus).toEqual({ width: '2px', offset: '2px' });
  });

  it('keeps exactly the five approved shared-value groups', () => {
    const byValue = new Map<string, string[]>();
    for (const [key, value] of Object.entries(colors)) {
      const keys = byValue.get(value) ?? [];
      keys.push(key);
      byValue.set(value, keys);
    }

    const sharedGroups = [...byValue.values()]
      .filter((keys) => keys.length > 1)
      .map((keys) => [...keys].sort().join('|'))
      .sort();

    expect(sharedGroups).toEqual(
      [
        ['background', 'foregroundOnAccent'],
        ['backgroundSubtle', 'surfaceInset'],
        ['surfaceHover', 'surfaceOverlay', 'accentMuted'],
        ['border', 'borderSubtle'],
        ['borderFocus', 'accent'],
      ]
        .map((keys) => [...keys].sort().join('|'))
        .sort(),
    );
  });

  it('limits legacy compatibility aliases to backgroundSubtle, border and accentMuted', () => {
    expect(colors.backgroundSubtle).toBe(colors.surfaceInset);
    expect(colors.border).toBe(colors.borderSubtle);
    expect(colors.accentMuted).toBe(colors.surfaceHover);
    expect(colors.accentMuted).toBe(colors.surfaceOverlay);

    expect(colors.background).toBe(colors.foregroundOnAccent);
    expect(colors.borderFocus).toBe(colors.accent);
  });

  it('defines the five breakpoint values used by responsive component APIs', () => {
    expect(breakpoints).toEqual({
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
      '2xl': '1536px',
    });
  });
});

/** WCAG relative luminance for a canonical `#rrggbb` token value. */
function relativeLuminance(hex: string): number {
  const channels = [0, 2, 4].map((offset) => {
    const channel = Number.parseInt(hex.slice(offset + 1, offset + 3), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

/** WCAG contrast ratio between two canonical token values. */
function contrastRatio(foreground: string, background: string): number {
  const lighter = Math.max(relativeLuminance(foreground), relativeLuminance(background));
  const darker = Math.min(relativeLuminance(foreground), relativeLuminance(background));
  return (lighter + 0.05) / (darker + 0.05);
}

const darkSurfaces = [
  'background',
  'backgroundSubtle',
  'surface',
  'surfaceRaised',
  'surfaceHover',
  'surfaceOverlay',
  'surfaceInset',
  'accentMuted',
  'dangerSurface',
  'successSurface',
  'warningSurface',
  'infoSurface',
  'overlay',
] as const;

function expectContrastOnAllSurfaces(role: keyof typeof colors, minimum: number): void {
  for (const surface of darkSurfaces) {
    expect(
      contrastRatio(colors[role], colors[surface]),
      `${role} on ${surface}`,
    ).toBeGreaterThanOrEqual(minimum);
  }
}

const statusPairs = [
  ['success', 'successSurface'],
  ['warning', 'warningSurface'],
  ['danger', 'dangerSurface'],
  ['info', 'infoSurface'],
] as const;

const accentStates = ['accent', 'accentHover', 'accentPressed'] as const;
const statusColors = ['success', 'warning', 'danger', 'info'] as const;

describe('semantic token contrast', () => {
  it('keeps primary text at WCAG AA normal-text contrast on every dark surface', () => {
    expectContrastOnAllSurfaces('foreground', 4.5);
  });

  it('keeps muted text at WCAG AA normal-text contrast on every dark surface', () => {
    expectContrastOnAllSurfaces('foregroundMuted', 4.5);
  });

  it('keeps subtle text at WCAG AA normal-text contrast on every dark surface', () => {
    expectContrastOnAllSurfaces('foregroundSubtle', 4.5);
  });

  it('keeps strong borders at WCAG 1.4.11 non-text contrast on every dark surface', () => {
    expectContrastOnAllSurfaces('borderStrong', 3);
  });

  it('keeps the focus ring at WCAG 1.4.11 non-text contrast on every dark surface', () => {
    expect(colors.borderFocus).toBe(colors.accent);
    expectContrastOnAllSurfaces('borderFocus', 3);
  });

  it('keeps status text at WCAG AA normal-text contrast on every dark surface', () => {
    for (const status of statusColors) {
      for (const surface of darkSurfaces) {
        expect(
          contrastRatio(colors[status], colors[surface]),
          `${status} on ${surface}`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('keeps accent text readable across accent, hover and pressed states', () => {
    for (const state of accentStates) {
      expect(
        contrastRatio(colors.foregroundOnAccent, colors[state]),
        `foregroundOnAccent on ${state}`,
      ).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('keeps accent text readable on every status color', () => {
    for (const status of statusColors) {
      expect(
        contrastRatio(colors.foregroundOnAccent, colors[status]),
        `foregroundOnAccent on ${status}`,
      ).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('keeps status text readable on its paired surface', () => {
    for (const [status, surface] of statusPairs) {
      expect(
        contrastRatio(colors[status], colors[surface]),
        `${status} on ${surface}`,
      ).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('keeps both destructive button states readable', () => {
    expect(contrastRatio(colors.foregroundOnAccent, colors.danger)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(colors.foreground, colors.dangerSurface)).toBeGreaterThanOrEqual(4.5);
  });
});
