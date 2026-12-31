import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
// @ts-expect-error -- @types/react-dom is not installed in this project
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import fontMetrics from "../assets/quran/mushaf-poc/font-metrics-p1.json";
import page from "../assets/quran/mushaf-poc/page-1.json";
import { MushafPageLines } from "../components/quran/mushaf-page-lines";
import { GLYPH_BLEED_EM, layoutMushafPage, type MushafLine } from "../lib/quran/mushaf-layout";

// Stand-ins that keep the props the component passes, so they can be asserted on.
const rendered = vi.hoisted(() => [] as { kind: string; props: any }[]);
vi.mock("react-native", async () => {
  const { createElement: h } = await import("react");
  const make = (kind: string) => (props: any) => {
    rendered.push({ kind, props });
    return h(kind, { "data-testid": props.testID }, props.children);
  };
  return { Text: make("span"), View: make("div") };
});

const sourceGlyphs = page.lines.flatMap((line) => line.glyphs);
const WIDTHS = [200, 240, 298, 360, 408];

function render(width: number) {
  rendered.length = 0;
  const html = renderToStaticMarkup(
    createElement(MushafPageLines, {
      lines: page.lines,
      metrics: fontMetrics,
      width,
      fontFamily: "MushafPageOne",
      color: "#000",
      renderSurahName: () => null,
    }),
  );
  const glyphs = rendered
    .filter((node) => node.props.testID?.startsWith("mushaf-glyph-"))
    .map((node) => node.props);
  return { html, glyphs };
}

/** Code point → glyph id and advance width, read straight from p1.ttf. */
function readFont() {
  const font = readFileSync(resolve(__dirname, "../assets/quran/mushaf-poc/fonts/p1.ttf"));
  const tables: Record<string, number> = {};
  for (let i = 0; i < font.readUInt16BE(4); i++) {
    const record = 12 + i * 16;
    tables[font.toString("ascii", record, record + 4)] = font.readUInt32BE(record + 8);
  }
  const subtable = tables.cmap + font.readUInt32BE(tables.cmap + 8);
  const segments = font.readUInt16BE(subtable + 6) / 2;
  const ends = subtable + 14;
  const starts = ends + segments * 2 + 2;
  const deltas = starts + segments * 2;
  const ranges = deltas + segments * 2;
  const glyphId = (code: number) => {
    for (let s = 0; s < segments; s++) {
      const start = font.readUInt16BE(starts + s * 2);
      if (code < start || code > font.readUInt16BE(ends + s * 2)) continue;
      const delta = font.readUInt16BE(deltas + s * 2);
      const range = font.readUInt16BE(ranges + s * 2);
      if (!range) return (code + delta) & 0xffff;
      const id = font.readUInt16BE(ranges + s * 2 + range + (code - start) * 2);
      return id ? (id + delta) & 0xffff : 0;
    }
    return 0;
  };
  const metricCount = font.readUInt16BE(tables.hhea + 34);
  return {
    glyphId,
    advance: (code: number) =>
      font.readUInt16BE(tables.hmtx + Math.min(glyphId(code), metricCount - 1) * 4),
    unitsPerEm: font.readUInt16BE(tables.head + 18),
  };
}

describe("Mushaf page 1 rendering", () => {
  it("renders all 36 glyphs exactly once, in source order, at their source location", () => {
    const { glyphs } = render(298);
    expect(glyphs).toHaveLength(36);
    expect(glyphs.map((g) => [g.testID.replace("mushaf-glyph-", ""), g.children])).toEqual(
      sourceGlyphs.map((g) => [g.location, g.text]),
    );
  });

  it("adds no characters of its own", () => {
    const text = render(298).html.replace(/<[^>]+>/g, "");
    expect(text).toBe(sourceGlyphs.map((g) => g.text).join(""));
  });

  it("keeps the eight source lines separate", () => {
    const layout = layoutMushafPage(page.lines, fontMetrics, 298);
    const places = (lines: MushafLine[]) =>
      lines.map((line) => [line.lineNumber, line.glyphs.map((g) => g.location)]);
    expect(layout.lines).toHaveLength(8);
    expect(places(layout.lines)).toEqual(places(page.lines));
    expect(render(298).html.match(/mushaf-line-/g)).toHaveLength(7);
  });

  it("keeps each ayah marker last among its ayah's glyphs", () => {
    const markers = [1, 2, 3, 4, 5, 6, 7].map((ayah) =>
      sourceGlyphs.filter((g) => g.location.startsWith(`1:${ayah}:`)).at(-1)!.location,
    );
    expect(markers).toEqual(["1:1:5", "1:2:5", "1:3:3", "1:4:4", "1:5:5", "1:6:4", "1:7:10"]);
  });

  it.each(WIDTHS)("fits every line without wrapping or overlap at width %i", (width) => {
    const layout = layoutMushafPage(page.lines, fontMetrics, width);
    for (const line of layout.lines) {
      line.glyphs.forEach((glyph, index) => {
        expect(glyph.x - layout.bleed).toBeGreaterThanOrEqual(-1e-6);
        expect(glyph.x + glyph.width + layout.bleed).toBeLessThanOrEqual(width + 1e-6);
        // Right to left: each word ends before the previous one starts.
        const previous = line.glyphs[index - 1];
        if (previous) expect(glyph.x + glyph.width).toBeLessThan(previous.x);
      });
    }
  });

  it("scales the font with the page width, up to the maximum", () => {
    const sizes = [...WIDTHS, 2000].map(
      (width) => layoutMushafPage(page.lines, fontMetrics, width).fontSize,
    );
    expect(sizes).toEqual([...sizes].sort((a, b) => a - b));
    expect(sizes.at(-1)).toBe(32);
    expect(GLYPH_BLEED_EM).toBeGreaterThanOrEqual(250 / 2048);
  });

  it("uses the advance widths that p1.ttf declares", () => {
    const font = readFont();
    expect(fontMetrics.unitsPerEm).toBe(font.unitsPerEm);
    expect(fontMetrics.spaceAdvance).toBe(font.advance(0x20));
    for (const glyph of sourceGlyphs) {
      const code = glyph.text.codePointAt(0)!;
      const key = code.toString(16).toUpperCase();
      expect((fontMetrics.advances as Record<string, number>)[key]).toBe(font.advance(code));
    }
  });

  describe("regression: repeated مَلِكِ", () => {
    const malik = sourceGlyphs.find((g) => g.location === "1:4:1")!;

    it("is caused by p1.ttf drawing '.' with the مَلِكِ glyph", () => {
      const font = readFont();
      expect(font.glyphId(0x2e)).toBe(font.glyphId(malik.text.codePointAt(0)!));
    });

    it.each(WIDTHS)("renders مَلِكِ once, with nothing that can truncate, at width %i", (width) => {
      const { html, glyphs } = render(width);
      expect(html.split(malik.text)).toHaveLength(2);
      for (const node of rendered) {
        expect(node.props.numberOfLines).toBeUndefined();
        expect(node.props.ellipsizeMode).toBeUndefined();
      }
      for (const glyph of glyphs) expect(Array.from(glyph.children as string)).toHaveLength(1);
    });
  });
});
