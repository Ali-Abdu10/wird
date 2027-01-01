import { Text, View } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";

/** Loaded by the reader screen together with the page fonts. */
export const SURAH_TITLE_FONT = "AmiriBold";

const FRAME = "#9A7748";
const BAND = "#EBDDC4";
const PAPER = "#FBF6EA";
const TITLE = "#1F1F1F";

/** Eight-pointed star: a square and the same square turned 45 degrees. */
function star(cx: number, cy: number, r: number) {
  const d = r * Math.SQRT1_2;
  return (
    `M${cx - d} ${cy - d}H${cx + d}V${cy + d}H${cx - d}Z ` +
    `M${cx} ${cy - r}L${cx + r} ${cy}L${cx} ${cy + r}L${cx - r} ${cy}Z`
  );
}

function diamond(cx: number, cy: number, r: number) {
  return `M${cx} ${cy - r}L${cx + r} ${cy}L${cx} ${cy + r}L${cx - r} ${cy}Z`;
}

/**
 * Framed surah title that takes a whole line of the page, so one surah is
 * clearly separated from the next. Drawn at its real size, never stretched.
 */
export function SurahHeader({ title, width, height }: { title: string; width: number; height: number }) {
  const middle = height / 2;
  const left = width * 0.23;
  const right = width - left;
  const point = height * 0.45;
  const top = 4;
  const bottom = height - 4;
  // Name panel with pointed, curved ends.
  const panel =
    `M${left} ${middle}Q${left + point * 0.2} ${top} ${left + point} ${top}` +
    `H${right - point}Q${right - point * 0.2} ${top} ${right} ${middle}` +
    `Q${right - point * 0.2} ${bottom} ${right - point} ${bottom}` +
    `H${left + point}Q${left + point * 0.2} ${bottom} ${left} ${middle}Z`;

  return (
    <View testID="surah-header" accessibilityRole="header" style={{ width, height }}>
      <Svg width={width} height={height}>
        <Rect x={0.75} y={0.75} width={width - 1.5} height={height - 1.5} rx={4} fill={BAND} stroke={FRAME} strokeWidth={1.5} />
        <Rect x={3.5} y={3.5} width={width - 7} height={height - 7} rx={2} fill="none" stroke={FRAME} strokeWidth={0.6} />
        {[width * 0.115, width * 0.885].map((cx) => (
          <Path key={`star-${cx}`} d={star(cx, middle, height * 0.32)} fill={PAPER} stroke={FRAME} strokeWidth={0.9} />
        ))}
        {[width * 0.115, width * 0.885].map((cx) => (
          <Circle key={`dot-${cx}`} cx={cx} cy={middle} r={height * 0.09} fill={FRAME} />
        ))}
        {[0.04, 0.19, 0.81, 0.96].map((at) => (
          <Path key={at} d={diamond(width * at, middle, height * 0.11)} fill={FRAME} />
        ))}
        <Path d={panel} fill={PAPER} stroke={FRAME} strokeWidth={1.2} />
      </Svg>
      <View
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: 0,
          right: 0,
          // Amiri's marks sit high in the line, so the name is nudged down.
          paddingTop: height * 0.045,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text
          allowFontScaling={false}
          numberOfLines={1}
          style={{
            color: TITLE,
            fontFamily: SURAH_TITLE_FONT,
            fontSize: height * 0.4,
            lineHeight: height,
            includeFontPadding: false,
            textAlign: "center",
            writingDirection: "rtl",
          }}
        >
          {title}
        </Text>
      </View>
    </View>
  );
}
