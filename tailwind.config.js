const palette = require("./theme/palette.json");
const plugin = require("tailwindcss/plugin");

const tailwindColorMap = {
  primary: ["primary", "color-primary"],
  "primary-text": ["primaryText", "color-primary-text"],
  "primary-soft": ["primarySoft", "color-primary-soft"],
  "on-primary": ["onPrimary", "color-on-primary"],
  background: ["background", "color-background"],
  surface: ["surface", "color-surface"],
  "surface-secondary": ["surfaceSecondary", "color-surface-secondary"],
  foreground: ["textPrimary", "color-foreground"],
  muted: ["textSecondary", "color-muted"],
  border: ["border", "color-border"],
  sage: ["sage", "color-sage"],
  brass: ["brass", "color-brass"],
  success: ["success", "color-success"],
  "success-soft": ["successSoft", "color-success-soft"],
  warning: ["warning", "color-warning"],
  "warning-soft": ["warningSoft", "color-warning-soft"],
  error: ["error", "color-error"],
  "error-soft": ["errorSoft", "color-error-soft"],
  "error-solid": ["errorSolid", "color-error-solid"],
  "on-error": ["onError", "color-on-error"],
  info: ["info", "color-info"],
  "info-soft": ["infoSoft", "color-info-soft"],
  overlay: ["overlay", "color-overlay"],
  shadow: ["shadow", "color-shadow"],
};

const tailwindColors = Object.fromEntries(
  Object.entries(tailwindColorMap).map(([className, [tokenKey, cssVar]]) => [
    className,
    {
      DEFAULT: `var(--${cssVar})`,
      light: palette.light[tokenKey],
      dark: palette.dark[tokenKey],
    },
  ]),
);

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,ts,tsx}",
    "./components/**/*.{js,ts,tsx}",
    "./features/**/*.{js,ts,tsx}",
    "./lib/**/*.{js,ts,tsx}",
    "./hooks/**/*.{js,ts,tsx}",
    "./theme/**/*.{js,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: tailwindColors,
      borderRadius: {
        control: "14px",
        card: "18px",
        modal: "24px",
      },
      spacing: {
        screen: "22px",
        card: "20px",
      },
    },
  },
  plugins: [
    plugin(({ addVariant }) => {
      addVariant("light", ':root:not([data-theme="dark"]) &');
      addVariant("dark", ':root[data-theme="dark"] &');
    }),
  ],
};
