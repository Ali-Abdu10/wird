/** Shared spacing scale. Values are logical pixels. */
export const spacing = {
  0: 0, 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24,
  8: 32, 10: 40, 12: 48, 16: 64, 20: 80,
} as const;
export const layout = {
  screenHorizontal: 22,
  screenTop: 24,
  sectionGap: 28,
  cardPadding: 20,
  contentMaxWidth: 720,
} as const;

/** Shared component geometry: avoid screen-specific size drift. */
export const componentSize = {
  buttonHeight: 52,
  inputHeight: 52,
  iconButtonSize: 44,
  avatarDefault: 48,
} as const;
