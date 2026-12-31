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

export const semanticColors = {
  light: {
    primary: palette.forest,
    primaryStrong: palette.forestDeep,
    accent: palette.brass,
    background: "#F4F7F3",
    surface: palette.white,
    surfaceMuted: "#E8EEE8",
    foreground: palette.ink,
    muted: "#66756B",
    border: "#D9E2DA",
    success: "#397A58",
    warning: "#A87336",
    error: "#B84E49",
  },
  dark: {
    primary: "#B7D4C5",
    primaryStrong: "#D3E5DA",
    accent: "#D5AE79",
    background: "#101915",
    surface: "#19231E",
    surfaceMuted: "#222E27",
    foreground: "#F1F1E9",
    muted: "#A4AEA3",
    border: "#344139",
    success: "#8CC7A2",
    warning: "#E0B779",
    error: "#F08B82",
  },
} as const;

export type WirdColorScheme = keyof typeof semanticColors;
export type WirdSemanticColor = keyof typeof semanticColors.light;
