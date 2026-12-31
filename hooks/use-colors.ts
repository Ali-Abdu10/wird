import { useThemeContext } from "@/lib/theme-provider";
import {
  ThemeColors,
  getElevation,
  radii,
  sizing,
  spacing,
  typography,
  type ColorScheme,
  type ElevationLevel,
  type ThemePalette,
} from "@/theme";

/**
 * Returns the active semantic color palette from the WIRD Design System.
 */
export function useColors(colorSchemeOverride?: ColorScheme): ThemePalette {
  const { colorScheme } = useThemeContext();
  const scheme = colorSchemeOverride ?? colorScheme;
  return ThemeColors[scheme];
}

/**
 * Returns the full set of active design tokens alongside scheme state.
 */
export function useThemeTokens() {
  const { colorScheme, isDark, colors, themePreference, setThemePreference, setColorScheme } =
    useThemeContext();

  return {
    colorScheme,
    isDark,
    colors,
    themePreference,
    setThemePreference,
    setColorScheme,
    spacing,
    radii,
    sizing,
    typography,
    elevation: (level: ElevationLevel = "none") => getElevation(colorScheme, level),
  };
}
