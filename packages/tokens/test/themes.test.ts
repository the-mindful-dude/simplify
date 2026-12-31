import { describe, expect, it } from 'vitest';

import {
  colors,
  defaultTheme,
  getThemeColors,
  themeCss,
  themeNames,
  themes,
} from '../src';
import source from '../src/source/themes.json';

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((offset) => {
    const channel = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrast(foreground: string, background: string): number {
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort(
    (a, b) => b - a,
  );

  return (lighter + 0.05) / (darker + 0.05);
}

const surfaces = [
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

describe('named theme contract', () => {
  it('keeps Cocoa as the default and exposes a distinct second palette', () => {
    expect(defaultTheme).toBe('cocoa');
    expect(themeNames).toEqual(['cocoa', 'graphite']);
    expect(themes.cocoa.colors).toEqual(colors);
    expect(getThemeColors('graphite')).not.toEqual(colors);
    expect(source.defaultTheme).toBe(defaultTheme);
  });

  it('defines the exact same semantic roles in every theme', () => {
    const canonicalRoles = Object.keys(source.themes.cocoa.colors).sort();
    for (const [name, theme] of Object.entries(themes)) {
      expect(Object.keys(theme.colors).sort(), name).toEqual(canonicalRoles);
      for (const [role, value] of Object.entries(theme.colors)) {
        expect(value, `${name}.${role}`).toMatch(/^#[0-9a-f]{6}$/i);
      }
    }
  });

  it('keeps normal text at WCAG AA contrast on every theme surface', () => {
    for (const [name, theme] of Object.entries(themes)) {
      for (const role of ['foreground', 'foregroundMuted', 'foregroundSubtle'] as const) {
        for (const surface of surfaces) {
          expect(
            contrast(theme.colors[role], theme.colors[surface]),
            `${name}: ${role} on ${surface}`,
          ).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });

  it('keeps focus and strong borders at WCAG non-text contrast', () => {
    for (const [name, theme] of Object.entries(themes)) {
      for (const role of ['borderStrong', 'borderFocus'] as const) {
        for (const surface of surfaces) {
          expect(
            contrast(theme.colors[role], theme.colors[surface]),
            `${name}: ${role} on ${surface}`,
          ).toBeGreaterThanOrEqual(3);
        }
      }
    }
  });

  it('preserves status semantics and readable status text in every palette', () => {
    for (const [name, theme] of Object.entries(themes)) {
      for (const role of ['success', 'warning', 'danger', 'info'] as const) {
        for (const surface of surfaces) {
          expect(
            contrast(theme.colors[role], theme.colors[surface]),
            `${name}: ${role} on ${surface}`,
          ).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });

  it('keeps foreground-on-accent readable across interactive and status colors', () => {
    for (const [name, theme] of Object.entries(themes)) {
      for (const role of [
        'accent',
        'accentHover',
        'accentPressed',
        'success',
        'warning',
        'danger',
        'info',
      ] as const) {
        expect(
          contrast(theme.colors.foregroundOnAccent, theme.colors[role]),
          `${name}: foregroundOnAccent on ${role}`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('generates a deterministic selector scope for each theme', () => {
    expect(themeCss).toContain(":root,\n[data-sd-theme='cocoa']");
    expect(themeCss).toContain("[data-sd-theme='graphite']");
  });
});
