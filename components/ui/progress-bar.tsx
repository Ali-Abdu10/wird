import { View, type StyleProp, type ViewStyle } from "react-native";

import { useColors } from "@/hooks/use-colors";
import { radii } from "@/theme";

export type ProgressTone = "primary" | "success" | "brass";

export interface ProgressBarProps {
  /** Progress percentage from 0 to 100. */
  value: number;
  tone?: ProgressTone;
  height?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Accessible progress indicator using sage track and semantic fill tokens.
 */
export function ProgressBar({
  value,
  tone = "primary",
  height = 8,
  style,
}: ProgressBarProps) {
  const colors = useColors();
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));

  const fillColor =
    tone === "success"
      ? colors.success
      : tone === "brass"
        ? colors.brass
        : colors.primary;

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped) }}
      style={[
        {
          height,
          width: "100%",
          borderRadius: radii.pill,
          backgroundColor: colors.sage,
          overflow: "hidden",
        },
        style,
      ]}
    >
      <View
        style={{
          height: "100%",
          width: `${clamped}%`,
          borderRadius: radii.pill,
          backgroundColor: fillColor,
        }}
      />
    </View>
  );
}
