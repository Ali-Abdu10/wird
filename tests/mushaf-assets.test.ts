import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const base = resolve(__dirname, "../assets/quran/mushaf-poc");

describe("604-page Mushaf asset registry", () => {
  it("has page data, metrics, and font assets for every page", () => {
    const pageFiles = readdirSync(base).filter((name) => /^page-\d+\.json$/.test(name));
    const metricFiles = readdirSync(base).filter((name) =>
      /^font-metrics-p\d+\.json$/.test(name),
    );
    const fontFiles = readdirSync(join(base, "fonts")).filter((name) => /^p\d+\.ttf$/.test(name));

    expect(pageFiles).toHaveLength(604);
    expect(metricFiles).toHaveLength(604);
    expect(fontFiles).toHaveLength(604);

    for (let page = 1; page <= 604; page += 1) {
      expect(existsSync(join(base, `page-${page}.json`))).toBe(true);
      expect(existsSync(join(base, `font-metrics-p${page}.json`))).toBe(true);
      expect(existsSync(join(base, "fonts", `p${page}.ttf`))).toBe(true);
    }
  });

  it.each([1, 2, 3, 4, 15, 100, 300, 564, 565, 566, 604])(
    "loads the exact page %i data and metrics with no missing glyph codepoints",
    (pageNumber) => {
      const page = JSON.parse(
        readFileSync(join(base, `page-${pageNumber}.json`), "utf8"),
      ) as {
        page: number;
        lines: Array<{ glyphs: Array<{ location: string; text: string }> }>;
      };
      const metrics = JSON.parse(
        readFileSync(join(base, `font-metrics-p${pageNumber}.json`), "utf8"),
      ) as { unitsPerEm: number; spaceAdvance: number; advances: Record<string, number> };

      expect(page.page).toBe(pageNumber);
      expect(page.lines.length).toBeGreaterThan(0);
      expect(metrics.unitsPerEm).toBeGreaterThan(0);
      expect(metrics.spaceAdvance).toBeGreaterThan(0);

      for (const line of page.lines) {
        for (const glyph of line.glyphs) {
          expect(glyph.location).not.toBe("");
          expect(glyph.text).not.toBe("");
          for (const character of Array.from(glyph.text)) {
            const key = character.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0");
            expect(metrics.advances[key]).toBeTypeOf("number");
          }
        }
      }
    },
  );

  it("uses a static explicit registry and loads only a requested page font name", () => {
    const registry = readFileSync(
      resolve(__dirname, "../lib/quran/mushaf-assets.ts"),
      "utf8",
    );
    expect(registry).not.toMatch(/require\(\s*[`'"][^"'`]*\$|require\(\s*[A-Za-z_$]/);
    expect(registry.match(/page-\$\{?\w*page/g)).toBeNull();
    expect(registry.match(/PAGE_DATA_LOADERS/g)?.length).toBeGreaterThan(0);
    expect(registry.match(/FONT_LOADERS/g)?.length).toBeGreaterThan(0);
    expect(registry.match(/require\("\.\.\/\.\.\/assets\/quran\/mushaf-poc\/page-\d+\.json"\)/g)).toHaveLength(604);
    expect(registry.match(/require\("\.\.\/\.\.\/assets\/quran\/mushaf-poc\/font-metrics-p\d+\.json"\)/g)).toHaveLength(604);
    expect(registry.match(/require\("\.\.\/\.\.\/assets\/quran\/mushaf-poc\/fonts\/p\d+\.ttf"\)/g)).toHaveLength(604);
  });

  it("keeps page 565's fallback policy and no random space glyph", () => {
    const metrics = JSON.parse(
      readFileSync(join(base, "font-metrics-p565.json"), "utf8"),
    ) as { unitsPerEm: number; spaceAdvance: number; advances: Record<string, number> };
    expect(metrics.unitsPerEm).toBe(2048);
    expect(metrics.spaceAdvance).toBe(Math.floor(2048 / 25));
    expect(metrics.advances["0020"]).toBeUndefined();
  });
});
