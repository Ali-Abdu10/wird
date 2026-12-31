import { Ionicons } from "@expo/vector-icons";
import { Text, View, type StyleProp, type ViewStyle } from "react-native";

import { useColors } from "@/hooks/use-colors";
import { radii, sizing, spacing, typography } from "@/theme";
import { PrimaryButton } from "./button";
import type { IconName } from "./icon-button";

export interface EmptyStateProps {
  icon?: IconName;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  /** Render inside a bordered surface card. Defaults to true. */
  bordered?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Unified empty state using restrained surfaces and the standard 52px PrimaryButton.
 */
export function EmptyState({
  icon = "leaf-outline",
  title,
  description,
  actionLabel,
  onAction,
  bordered = true,
  style,
}: EmptyStateProps) {
  const colors = useColors();

  return (
    <View
      style={[
        {
          alignItems: "center",
          justifyContent: "center",
          gap: spacing.md,
          paddingHorizontal: spacing.xxl,
          paddingVertical: spacing.section + spacing.xs,
          borderRadius: sizing.cardRadius,
          backgroundColor: bordered ? colors.surface : "transparent",
          borderWidth: bordered ? 1 : 0,
          borderStyle: bordered ? "dashed" : "solid",
          borderColor: colors.border,
        },
        style,
      ]}
    >
      <View
        style={{
          width: 56,
          height: 56,
          borderRadius: radii.control + 2,
          backgroundColor: colors.surfaceSecondary,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Ionicons name={icon} size={26} color={colors.primaryText} />
      </View>

      <View style={{ alignItems: "center", gap: spacing.xs, maxWidth: 300 }}>
        <Text
          style={[
            typography.sectionTitle,
            { color: colors.textPrimary, textAlign: "center" },
          ]}
        >
          {title}
        </Text>
        <Text
          style={[
            typography.body,
            { color: colors.textSecondary, textAlign: "center" },
          ]}
        >
          {description}
        </Text>
      </View>

      {actionLabel && onAction ? (
        <View style={{ marginTop: spacing.xs, minWidth: 196 }}>
          <PrimaryButton title={actionLabel} onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}
