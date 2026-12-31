import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Appearance, View, useColorScheme as useSystemColorScheme } from "react-native";
import { colorScheme as nativewindColorScheme, vars } from "nativewind";

import {
  ThemeColors,
  cssVarByToken,
  type ColorScheme,
  type ThemeColorName,
  type ThemePalette,
} from "@/theme";

export type ThemePreference = ColorScheme | "system";

type ThemeContextValue = {
  colorScheme: ColorScheme;
  isDark: boolean;
  colors: ThemePalette;
  themePreference: ThemePreference;
  setThemePreference: (preference: ThemePreference) => void;
  setColorScheme: (scheme: ColorScheme) => void;
};

const STORAGE_KEY = "wird.theme";
const ThemeContext = createContext<ThemeContextValue | null>(null);

function buildCssVarEntries(scheme: ColorScheme): Record<string, string> {
  const palette = ThemeColors[scheme];
  const entries: Record<string, string> = {};
  (Object.keys(cssVarByToken) as ThemeColorName[]).forEach((token) => {
    entries[cssVarByToken[token]] = palette[token];
  });
  return entries;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useSystemColorScheme() === "dark" ? "dark" : "light";
  const [themePreference, setThemePreferenceState] = useState<ThemePreference>("system");
  const colorScheme: ColorScheme = themePreference === "system" ? systemScheme : themePreference;

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (active && (stored === "light" || stored === "dark" || stored === "system")) {
          setThemePreferenceState(stored);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const applyScheme = useCallback((scheme: ColorScheme) => {
    nativewindColorScheme.set(scheme);
    Appearance.setColorScheme?.(scheme);
    if (typeof document !== "undefined") {
      const root = document.documentElement;
      root.dataset.theme = scheme;
      root.classList.toggle("dark", scheme === "dark");
      const cssVars = buildCssVarEntries(scheme);
      Object.entries(cssVars).forEach(([name, value]) => {
        root.style.setProperty(`--${name}`, value);
      });
    }
  }, []);

  const setThemePreference = useCallback((preference: ThemePreference) => {
    setThemePreferenceState(preference);
    void AsyncStorage.setItem(STORAGE_KEY, preference);
  }, []);

  const setColorScheme = useCallback(
    (scheme: ColorScheme) => {
      setThemePreference(scheme);
    },
    [setThemePreference],
  );

  useEffect(() => {
    applyScheme(colorScheme);
  }, [applyScheme, colorScheme]);

  const themeVariables = useMemo(() => vars(buildCssVarEntries(colorScheme)), [colorScheme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      colorScheme,
      isDark: colorScheme === "dark",
      colors: ThemeColors[colorScheme],
      themePreference,
      setThemePreference,
      setColorScheme,
    }),
    [colorScheme, setColorScheme, setThemePreference, themePreference],
  );

  return (
    <ThemeContext.Provider value={value}>
      <View style={[{ flex: 1, backgroundColor: ThemeColors[colorScheme].background }, themeVariables]}>
        {children}
      </View>
    </ThemeContext.Provider>
  );
}

export function useThemeContext(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useThemeContext must be used within ThemeProvider");
  return ctx;
}
