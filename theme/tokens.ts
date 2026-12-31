import { Platform, type TextStyle, type ViewStyle } from "react-native";

import palette from "./palette.json";

export type ColorScheme = "light" | "dark";

export interface ThemePalette {
  /** Primary action surface (Primary Forest in light mode; contrast-tuned forest in dark mode). */
  primary: string;
  /** Accessible brand color for links, eyebrows, active icons, and small text. */
  primaryText: string;
  /** Subtle brand-tinted surface for active selections and icon containers. */
  primarySoft: string;
  /** High-contrast foreground rendered on top of `primary`. */
  onPrimary: string;
  /** Screen canvas background. */
  background: string;
  /** Primary card, input, sheet, and navigation surface. Always white in light mode. */
  surface: string;
  /** Secondary grouped surface (segmented control track, disabled input, subtle row press). */
  surfaceSecondary: string;
  /** Main body and heading text color. */
  textPrimary: string;
  /** Secondary supporting copy, metadata, and placeholder color. */
  textSecondary: string;
  /** Neutral hairline divider and control border color. */
  border: string;
  /** Soft sage tone for progress tracks, subtle accents, and neutral chips. */
  sage: string;
  /**
   * Warm brass accent for icons, borders, and decorative dots only.
   * Do NOT use `brass` for small text in light mode (3.12:1 on white); use `warning` instead.
   */
  brass: string;
  success: string;
  successSoft: string;
  /** Accessible warning/brass-adjacent foreground color for badges and status copy. */
  warning: string;
  warningSoft: string;
  /** Accessible error text, icon, and border color. */
  error: string;
  errorSoft: string;
  /** Solid destructive button fill paired with `onError`. */
  errorSolid: string;
  onError: string;
  info: string;
  infoSoft: string;
  /** Modal and bottom-sheet backdrop scrim. */
  overlay: string;
  /** Base shadow color used with minimal opacity in light mode. */
  shadow: string;
}

export type ThemeColorName = keyof ThemePalette;

export const ThemeColors: Record<ColorScheme, ThemePalette> = {
  light: palette.light,
  dark: palette.dark,
};

/**
 * Single mapping between semantic palette keys and CSS custom properties
 * consumed by Tailwind / NativeWind.
 */
export const cssVarByToken: Record<ThemeColorName, string> = {
  primary: "color-primary",
  primaryText: "color-primary-text",
  primarySoft: "color-primary-soft",
  onPrimary: "color-on-primary",
  background: "color-background",
  surface: "color-surface",
  surfaceSecondary: "color-surface-secondary",
  textPrimary: "color-foreground",
  textSecondary: "color-muted",
  border: "color-border",
  sage: "color-sage",
  brass: "color-brass",
  success: "color-success",
  successSoft: "color-success-soft",
  warning: "color-warning",
  warningSoft: "color-warning-soft",
  error: "color-error",
  errorSoft: "color-error-soft",
  errorSolid: "color-error-solid",
  onError: "color-on-error",
  info: "color-info",
  infoSoft: "color-info-soft",
  overlay: "color-overlay",
  shadow: "color-shadow",
};

/** Centralized spacing scale. */
export const spacing = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  section: 28,
  screenTop: 20,
  screenBottom: 32,
  screenX: 22,
} as const;

/** Centralized border-radius scale. */
export const radii = {
  sm: 10,
  control: 14,
  card: 18,
  modal: 24,
  pill: 999,
} as const;

/** Centralized component sizing metrics. */
export const sizing = {
  buttonHeight: 52,
  inputHeight: 52,
  iconButtonSize: 44,
  cardRadius: radii.card,
  controlRadius: radii.control,
  pillRadius: radii.pill,
  screenPaddingX: spacing.screenX,
  cardPadding: 20,
  controlPaddingX: 16,
  buttonPaddingX: 20,
  iconSizeSm: 18,
  iconSizeMd: 20,
  iconSizeLg: 24,
  dividerThickness: 1,
  tabBarBaseHeight: 64,
  minTouchTarget: 44,
} as const;

/**
 * Platform-native system sans-serif stack supporting both Arabic and English cleanly.
 * No custom font files are bundled in this phase.
 */
export const fontFamily: string =
  Platform.select({
    ios: "System",
    android: "sans-serif",
    web: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Noto Sans Arabic', Tahoma, Arial, sans-serif",
    default: "System",
  }) ?? "System";

/** Centralized typography scale with generous line-heights for Arabic & Latin legibility. */
export const typography = {
  display: {
    fontFamily,
    fontSize: 32,
    lineHeight: 40,
    fontWeight: "700",
  } satisfies TextStyle,
  screenTitle: {
    fontFamily,
    fontSize: 26,
    lineHeight: 34,
    fontWeight: "700",
  } satisfies TextStyle,
  sectionTitle: {
    fontFamily,
    fontSize: 18,
    lineHeight: 26,
    fontWeight: "700",
  } satisfies TextStyle,
  cardTitle: {
    fontFamily,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: "700",
  } satisfies TextStyle,
  body: {
    fontFamily,
    fontSize: 15,
    lineHeight: 23,
    fontWeight: "400",
  } satisfies TextStyle,
  bodyStrong: {
    fontFamily,
    fontSize: 15,
    lineHeight: 23,
    fontWeight: "600",
  } satisfies TextStyle,
  label: {
    fontFamily,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
  } satisfies TextStyle,
  caption: {
    fontFamily,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "400",
  } satisfies TextStyle,
  badge: {
    fontFamily,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600",
  } satisfies TextStyle,
  eyebrow: {
    fontFamily,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "700",
  } satisfies TextStyle,
  tabLabel: {
    fontFamily,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "600",
  } satisfies TextStyle,
  button: {
    fontFamily,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "700",
  } satisfies TextStyle,
} as const;

export type ElevationLevel = "none" | "subtle" | "floating";

/**
 * Restrained elevation helper. Light mode uses ultra-subtle shadows; dark mode
 * relies on border separation instead of heavy drop shadows.
 */
export function getElevation(
  scheme: ColorScheme,
  level: ElevationLevel = "none",
): ViewStyle {
  if (level === "none" || scheme === "dark") {
    return {};
  }

  const shadowColor = ThemeColors[scheme].shadow;
  if (level === "subtle") {
    return (
      Platform.select<ViewStyle>({
        ios: {
          shadowColor,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.04,
          shadowRadius: 8,
        },
        android: {
          elevation: 1,
        },
        web: {
          boxShadow: "0 2px 10px rgba(23, 59, 50, 0.05)",
        } as ViewStyle,
        default: {},
      }) ?? {}
    );
  }

  return (
    Platform.select<ViewStyle>({
      ios: {
        shadowColor,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.07,
        shadowRadius: 16,
      },
      android: {
        elevation: 3,
      },
      web: {
        boxShadow: "0 6px 20px rgba(23, 59, 50, 0.08)",
      } as ViewStyle,
      default: {},
    }) ?? {}
  );
}
