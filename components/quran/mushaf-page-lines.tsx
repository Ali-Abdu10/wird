import type { ReactNode } from "react";
import { Text, View } from "react-native";

import {
  layoutMushafPage,
  type MushafFontMetrics,
  type MushafLine,
} from "../../lib/quran/mushaf-layout";

type Props = {
  lines: MushafLine[];
  metrics: MushafFontMetrics;
  width: number;
  fontFamily: string;
  color: string;
  renderSurahName: (line: MushafLine) => ReactNode;
  renderBasmallah?: (line: MushafLine) => ReactNode;
};

export function MushafPageLines({
  lines,
  metrics,
  width,
  fontFamily,
  color,
  renderSurahName,
  renderBasmallah,
}: Props) {
  const layout = layoutMushafPage(lines, metrics, width);

  return (
    <>
      {layout.lines.map((line) => {
        if (line.type === "surah_name") {
          return <View key={line.lineNumber}>{renderSurahName(line)}</View>;
        }

        if (line.type === "basmallah") {
          return (
            <View
              key={line.lineNumber}
              testID={`mushaf-line-${line.lineNumber}`}
              style={{
                width,
                height: layout.lineHeight,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {renderBasmallah?.(line)}
            </View>
          );
        }

        // Positions are computed from the left edge, so the line stays LTR
        // even when the app language is Arabic.
        return (
          <View
            key={line.lineNumber}
            testID={`mushaf-line-${line.lineNumber}`}
            style={{ width, height: layout.lineHeight, direction: "ltr" }}
          >
            {line.glyphs.map((glyph) => (
              <Text
                key={glyph.location}
                testID={`mushaf-glyph-${glyph.location}`}
                allowFontScaling={false}
                style={{
                  position: "absolute",
                  top: 0,
                  start: glyph.x - layout.bleed,
                  width: glyph.width + 2 * layout.bleed,
                  color,
                  fontFamily,
                  fontSize: layout.fontSize,
                  lineHeight: layout.lineHeight,
                  textAlign: "center",
                  includeFontPadding: false,
                }}
              >
                {glyph.text}
              </Text>
            ))}
          </View>
        );
      })}
    </>
  );
}
