import { themeSource, tokenSource } from './outputs/tokens.generated';

/** The named semantic color palettes supported by the platform. */
export const themes = themeSource.themes;
export type ThemeName = keyof typeof themes;
export type ThemeColors = (typeof themes)[ThemeName]['colors'];

/** Cocoa / Burnt Apricot remains the stable default palette. */
export const defaultTheme: ThemeName = themeSource.defaultTheme;
export const themeNames = Object.keys(themes) as ThemeName[];

/** Resolve semantic colors for a named palette without component-level conditionals. */
export function getThemeColors(theme: ThemeName): ThemeColors {
  return themes[theme].colors;
}

/** Default-theme compatibility export for existing UI consumers. */
export const colors = getThemeColors(defaultTheme);
export const radii = tokenSource.radius;
export const spacing = tokenSource.spacing;
export const typography = tokenSource.font;
export const motion = tokenSource.motion;
export const zIndex = tokenSource.zIndex;
export const breakpoints = tokenSource.breakpoint;
export const layout = tokenSource.layout;
export const opacity = tokenSource.opacity;
export const controls = tokenSource.control;
export const icons = tokenSource.icon;
export const focus = tokenSource.focus;

export const tokens = {
  color: colors,
  radius: radii,
  spacing,
  font: typography,
  motion,
  zIndex,
  breakpoint: breakpoints,
  layout,
  opacity,
  control: controls,
  icon: icons,
  focus,
} as const;

export type ColorToken = keyof typeof colors;
export type RadiusToken = keyof typeof radii;
export type SpacingToken = keyof typeof spacing;
export type TypographyToken = keyof typeof typography;
export type MotionToken = keyof typeof motion;
export type ZIndexToken = keyof typeof zIndex;
export type Breakpoint = keyof typeof breakpoints;
export type LayoutToken = keyof typeof layout;
export type OpacityToken = keyof typeof opacity;
export type ControlToken = keyof typeof controls;
export type IconToken = keyof typeof icons;
export type FocusToken = keyof typeof focus;

function toKebabCase(key: string): string {
  return key.replace(/([A-Z])/g, '-$1').toLowerCase();
}

type TokenGroups = Readonly<Record<string, Readonly<Record<string, string>>>>;
const groups: TokenGroups = tokens;

/** Default palette variables, retained for consumers that need to inspect them. */
export const cssVariables: Readonly<Record<string, string>> = Object.freeze(
  Object.fromEntries(
    Object.entries(groups).flatMap(([group, values]) =>
      Object.entries(values).map(
        ([key, value]) => [`--sd-${toKebabCase(group)}-${toKebabCase(key)}`, value] as const,
      ),
    ),
  ),
);

/**
 * Complete stylesheet for every named theme. The default theme is also applied
 * to :root so server-rendered pages have a deterministic palette before JS.
 */
export const themeCss =
  Object.entries(themes)
    .map(([themeName, theme]) => {
      const themeGroups: TokenGroups = { ...tokenSource, color: theme.colors };
      const declarations = Object.entries(themeGroups).flatMap(([group, values]) =>
        Object.entries(values).map(
          ([key, value]) => `  --sd-${toKebabCase(group)}-${toKebabCase(key)}: ${value};`,
        ),
      );
      const selector =
        themeName === defaultTheme
          ? `:root,\n[data-sd-theme='${themeName}']`
          : `[data-sd-theme='${themeName}']`;

      return `${selector} {\n${declarations.join('\n')}\n}`;
    })
    .join('\n\n') + '\n';

/** Backwards-compatible stylesheet export, now containing every theme. */
export const tokenCss = themeCss;
