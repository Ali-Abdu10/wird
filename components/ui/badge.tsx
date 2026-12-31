import { Ionicons } from "@expo/vector-icons";
import { Text, View, type StyleProp, type ViewStyle } from "react-native";

import { useColors } from "@/hooks/use-colors";
import { radii, spacing, typography } from "@/theme";
import type { IconName } from "./icon-button";

export type BadgeTone = "neutral" | "primary" | "success" | "warning" | "error" | "info";

export interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  icon?: IconName;
  /** Optional subtle brass/status dot beside the label. */
  dot?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Semantic status badge.
 * Uses accessible foreground tokens (never low-contrast raw brass for small text).
 */
export function Badge({
  label,
  tone = "neutral",
  icon,
  dot = false,
  style,
}: BadgeProps) {
  const colors = useColors();

  const palette = {
    neutral: {
      bg: colors.surfaceSecondary,
      fg: colors.textSecondary,
      dot: colors.textSecondary,
    },
    primary: {
      bg: colors.primarySoft,
      fg: colors.primaryText,
      dot: colors.primary,
    },
    success: {
      bg: colors.successSoft,
      fg: colors.success,
      dot: colors.success,
    },
    warning: {
      bg: colors.warningSoft,
      fg: colors.warning,
      dot: colors.brass,
    },
    error: {
      bg: colors.errorSoft,
      fg: colors.error,
      dot: colors.error,
    },
    info: {
      bg: colors.infoSoft,
      fg: colors.info,
      dot: colors.info,
    },
  }[tone];

  return (
    <View
      style={[
        {
          alignSelf: "flex-start",
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.xs + 1,
          borderRadius: radii.pill,
          paddingHorizontal: 10,
          paddingVertical: 5,
          backgroundColor: palette.bg,
        },
        style,
      ]}
    >
      {dot ? (
        <View
          style={{
            width: 6,
            height: 6,
            borderRadius: radii.pill,
            backgroundColor: palette.dot,
          }}
        />
      ) : null}
      {icon ? <Ionicons name={icon} size={13} color={palette.fg} /> : null}
      <Text style={[typography.badge, { color: palette.fg }]}>{label}</Text>
    </View>
  );
}
