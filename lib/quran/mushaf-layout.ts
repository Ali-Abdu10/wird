/**
 * Geometry for a QPC V1 Mushaf page.
 *
 * Every source glyph is one whole word (or ayah marker) drawn by the page font.
 * It must never be joined into a line string: p1.ttf also maps ASCII characters
 * to words (U+002E "." draws the same glyph as مَلِكِ), so any character the
 * platform adds to a line, such as an ellipsis, shows up as Quran text.
 */

export type MushafGlyph = { location: string; text: string };

export type MushafLine = {
  lineNumber: number;
  type: string;
  centered: boolean;
  glyphs: MushafGlyph[];
};

export type MushafFontMetrics = {
  unitsPerEm: number;
  spaceAdvance: number;
  /** Advance width in font units, keyed by 4-digit uppercase hex code point. */
  advances: Record<string, number>;
};

export type PositionedGlyph = MushafGlyph & { x: number; width: number };

export const MAX_GLYPH_FONT_SIZE = 32;
/** Room for the font's ascent (2541) plus descent (1378) on 2048 units. */
export const LINE_HEIGHT_EM = 1.92;
/** Some glyphs draw up to 0.123em past their advance width. */
export const GLYPH_BLEED_EM = 0.15;

function advanceOf(glyph: MushafGlyph, metrics: MushafFontMetrics): number {
  const codepoints = Array.from(glyph.text);
  if (codepoints.length === 0) {
    throw new Error(`Empty glyph text for ${glyph.location}`);
  }

  return codepoints.reduce((total, character) => {
    const codepoint = character.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0");
    const advance = metrics.advances[codepoint];
    if (advance === undefined) {
      throw new Error(`No font metrics for U+${codepoint} at ${glyph.location}`);
    }
    return total + advance;
  }, 0);
}

function lineUnits(line: MushafLine, metrics: MushafFontMetrics): number {
  const words = line.glyphs.reduce((sum, glyph) => sum + advanceOf(glyph, metrics), 0);
  return words + metrics.spaceAdvance * Math.max(0, line.glyphs.length - 1);
}

/**
 * Places glyphs right to left in source order, using one font size for the whole
 * page so that the widest line fits `availableWidth`. `x` is the distance from
 * the line's left edge.
 */
export function layoutMushafPage(
  lines: MushafLine[],
  metrics: MushafFontMetrics,
  availableWidth: number,
) {
  const widest = Math.max(1, ...lines.map((line) => lineUnits(line, metrics)));
  // The bleed is reserved on both sides so edge glyphs are never cut off.
  const fontSize = Math.min(
    MAX_GLYPH_FONT_SIZE,
    availableWidth / (widest / metrics.unitsPerEm + 2 * GLYPH_BLEED_EM),
  );
  const scale = fontSize / metrics.unitsPerEm;
  const bleed = fontSize * GLYPH_BLEED_EM;

  return {
    fontSize,
    lineHeight: fontSize * LINE_HEIGHT_EM,
    bleed,
    lines: lines.map((line) => {
      const width = lineUnits(line, metrics) * scale;
      let right = line.centered ? (availableWidth + width) / 2 : availableWidth - bleed;
      const glyphs: PositionedGlyph[] = line.glyphs.map((glyph) => {
        const glyphWidth = advanceOf(glyph, metrics) * scale;
        const positioned = { ...glyph, x: right - glyphWidth, width: glyphWidth };
        right -= glyphWidth + metrics.spaceAdvance * scale;
        return positioned;
      });
      return { ...line, glyphs };
    }),
  };
}
