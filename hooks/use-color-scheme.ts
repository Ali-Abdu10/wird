import { useThemeContext } from "@/lib/theme-provider";

/**
 * Returns the effective color scheme ("light" | "dark") from ThemeProvider,
 * ensuring web and native always respect the user's selected preference.
 */
export function useColorScheme() {
  return useThemeContext().colorScheme;
}
