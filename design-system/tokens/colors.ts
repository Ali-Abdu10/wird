import themeConfig from "@/theme.config";

/** Brand colors are kept separate from semantic surfaces. Ivory is an accent, not the app canvas. */
export const palette = {
  forest: "#173B32",
  forestDeep: "#102B25",
  ivory: "#F5F1E8",
  paper: "#FFFEFA",
  brass: "#B88950",
  sage: "#DCE5DC",
  ink: "#242A26",
  white: "#FFFFFF",
} as const;

/** Runtime semantic colors come from the same source as NativeWind/Tailwind. */
const source = themeConfig.themeColors;
export const semanticColors = {
  light: {
    primary: source.primary.light,
    primaryStrong: source.primaryStrong.light,
    accent: source.accent.light,
    background: source.background.light,
    surface: source.surface.light,
    surfaceMuted: source.surfaceMuted.light,
    foreground: source.foreground.light,
    muted: source.muted.light,
    border: source.border.light,
    success: source.success.light,
    warning: source.warning.light,
    error: source.error.light,
  },
  dark: {
    primary: source.primary.dark,
    primaryStrong: source.primaryStrong.dark,
    accent: source.accent.dark,
    background: source.background.dark,
    surface: source.surface.dark,
    surfaceMuted: source.surfaceMuted.dark,
    foreground: source.foreground.dark,
    muted: source.muted.dark,
    border: source.border.dark,
    success: source.success.dark,
    warning: source.warning.dark,
    error: source.error.dark,
  },
} as const;

export type WirdColorScheme = keyof typeof semanticColors;
export type WirdSemanticColor = keyof typeof semanticColors.light;
