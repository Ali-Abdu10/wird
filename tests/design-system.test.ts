import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import palette from "../theme/palette.json";

function relativeLuminance(hex: string): number {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(hexA: string, hexB: string): number {
  const la = relativeLuminance(hexA);
  const lb = relativeLuminance(hexB);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

describe("WIRD Design System tokens", () => {
  it("preserves exact approved light mode identity colors", () => {
    expect(palette.light.primary).toBe("#173B32");
    expect(palette.light.background).toBe("#F4F6F1");
    expect(palette.light.surface).toBe("#FFFFFF");
    expect(palette.light.surfaceSecondary).toBe("#E8EEE8");
    expect(palette.light.textPrimary).toBe("#242A26");
    expect(palette.light.textSecondary).toBe("#66756B");
    expect(palette.light.border).toBe("#D9E2DA");
    expect(palette.light.sage).toBe("#DCE5DC");
    expect(palette.light.brass).toBe("#B88950");
  });

  it("preserves exact approved dark mode palette colors", () => {
    expect(palette.dark.background).toBe("#101915");
    expect(palette.dark.surface).toBe("#19231E");
    expect(palette.dark.surfaceSecondary).toBe("#222E27");
    expect(palette.dark.textPrimary).toBe("#F1F1E9");
    expect(palette.dark.border).toBe("#344139");
  });

  it("keeps identical token keys across light and dark palettes", () => {
    expect(Object.keys(palette.dark).sort()).toEqual(
      Object.keys(palette.light).sort(),
    );
  });

  it("enforces centralized sizing specifications in theme/tokens.ts", () => {
    const tokensSource = readFileSync(resolve("theme/tokens.ts"), "utf8");
    expect(tokensSource).toContain("buttonHeight: 52");
    expect(tokensSource).toContain("inputHeight: 52");
    expect(tokensSource).toContain("iconButtonSize: 44");
    expect(tokensSource).toContain("card: 18");
    expect(tokensSource).toContain("control: 14");
    expect(tokensSource).toContain("screenX: 22");
    expect(tokensSource).toContain("cardPadding: 20");
  });

  it("keeps global.css synchronized with palette.json", () => {
    const css = readFileSync(resolve("global.css"), "utf8");
    for (const value of Object.values(palette.light)) {
      expect(css).toContain(value);
    }
    for (const value of Object.values(palette.dark)) {
      expect(css).toContain(value);
    }
  });

  it("meets WCAG AA contrast for interactive and text pairings", () => {
    expect(contrastRatio(palette.light.onPrimary, palette.light.primary)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.light.textPrimary, palette.light.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.light.textSecondary, palette.light.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.light.warning, palette.light.warningSoft)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.light.success, palette.light.successSoft)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.light.error, palette.light.errorSoft)).toBeGreaterThanOrEqual(4.5);

    expect(contrastRatio(palette.dark.onPrimary, palette.dark.primary)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.dark.primaryText, palette.dark.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.dark.textPrimary, palette.dark.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.dark.textPrimary, palette.dark.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.dark.textSecondary, palette.dark.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.dark.textSecondary, palette.dark.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.dark.textSecondary, palette.dark.surfaceSecondary)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.dark.warning, palette.dark.warningSoft)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.dark.success, palette.dark.successSoft)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.dark.error, palette.dark.errorSoft)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.dark.primary, palette.dark.surface)).toBeGreaterThanOrEqual(3.0);
  });
});
