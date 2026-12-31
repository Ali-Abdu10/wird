import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
// @ts-expect-error -- @types/react-dom is not installed in this project
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { MushafPageLines } from "../components/quran/mushaf-page-lines";
import {
  layoutMushafPage,
  type MushafFontMetrics,
  type MushafLine,
} from "../lib/quran/mushaf-layout";

const rendered = vi.hoisted(() => [] as { kind: string; props: any }[]);
vi.mock("react-native", async () => {
  const { createElement: h } = await import("react");
  const make = (kind: string) => (props: any) => {
    rendered.push({ kind, props });
    return h(kind, { "data-testid": props.testID }, props.children);
  };
  return { Text: make("span"), View: make("div") };
});

type PageFixture = {
  page: number;
  lineCount: number;
  lines: MushafLine[];
};

function loadFixture(pageNumber: number) {
  const base = resolve(__dirname, "../assets/quran/mushaf-poc");
  const page = JSON.parse(
    readFileSync(resolve(base, `page-${pageNumber}.json`), "utf8"),
  ) as PageFixture;
  const metrics = JSON.parse(
    readFileSync(resolve(base, `font-metrics-p${pageNumber}.json`), "utf8"),
  ) as MushafFontMetrics;
  return { page, metrics };
}

function renderPage(pageNumber: number, width: number) {
  const { page, metrics } = loadFixture(pageNumber);
  rendered.length = 0;
  const html = renderToStaticMarkup(
    createElement(MushafPageLines, {
      lines: page.lines,
      metrics,
      width,
      fontFamily: `MushafPage${pageNumber}`,
      color: "#000",
      renderSurahName: () => null,
    }),
  );
  const glyphNodes = rendered.filter((node) =>
    node.props.testID?.startsWith("mushaf-glyph-"),
  );
  return { page, metrics, html, glyphNodes };
}

describe.each([2, 3])("Mushaf page %i uses isolated glyph positioning", (pageNumber) => {
  it("renders each source glyph exactly once, in source order and at its source location", () => {
    const { page, glyphNodes } = renderPage(pageNumber, 360);
    const source = page.lines.flatMap((line) => line.glyphs);
    expect(glyphNodes).toHaveLength(source.length);
    expect(
      glyphNodes.map(({ props }) => [
        props.testID.replace("mushaf-glyph-", ""),
        props.children,
      ]),
    ).toEqual(source.map((glyph) => [glyph.location, glyph.text]));
  });

  it("does not insert, truncate, or transform glyph text", () => {
    const { page, html, glyphNodes } = renderPage(pageNumber, 360);
    const sourceText = page.lines.flatMap((line) => line.glyphs).map((g) => g.text).join("");
    expect(html.replace(/<[^>]+>/g, "")).toBe(sourceText);
    for (const { props } of glyphNodes) {
      expect(props.numberOfLines).toBeUndefined();
      expect(props.ellipsizeMode).toBeUndefined();
      const codepoints = Array.from(props.children as string);
      expect(codepoints.length).toBeGreaterThan(0);
      for (const character of codepoints) {
        const key = character.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0");
        expect(loadFixture(pageNumber).metrics.advances[key]).toBeTypeOf("number");
      }
    }
  });

  it("preserves every layout line and its glyph order", () => {
    const { page } = renderPage(pageNumber, 360);
    const layout = layoutMushafPage(page.lines, loadFixture(pageNumber).metrics, 360);
    expect(layout.lines).toHaveLength(page.lineCount);
    expect(layout.lines.map((line) => line.glyphs.map((g) => g.location))).toEqual(
      page.lines.map((line) => line.glyphs.map((g) => g.location)),
    );
  });

  it.each([200, 240, 298, 360, 408])(
    "keeps every positioned glyph within the line at width %i",
    (width) => {
      const { page, metrics } = loadFixture(pageNumber);
      const layout = layoutMushafPage(page.lines, metrics, width);
      for (const line of layout.lines) {
        line.glyphs.forEach((glyph, index) => {
          expect(glyph.x - layout.bleed).toBeGreaterThanOrEqual(-1e-6);
          expect(glyph.x + glyph.width + layout.bleed).toBeLessThanOrEqual(width + 1e-6);
          const previous = line.glyphs[index - 1];
          if (previous) expect(glyph.x + glyph.width).toBeLessThan(previous.x);
        });
      }
    },
  );
});
