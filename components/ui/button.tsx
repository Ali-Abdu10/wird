import { Ionicons } from "@expo/vector-icons";
import { ActivityIndicator, Pressable, Text, type StyleProp, type ViewStyle } from "react-native";

import { useColors } from "@/hooks/use-colors";
import { sizing, spacing, typography } from "@/theme";
import type { IconName } from "./icon-button";

export type ButtonTone = "default" | "danger";

export interface BaseButtonProps {
  title: string;
  onPress?: () => void;
  icon?: IconName;
  iconPosition?: "start" | "end";
  tone?: ButtonTone;
  disabled?: boolean;
  loading?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Unified primary action button.
 * Fixed height (52) and radius (14) with high-contrast white text on forest (or danger solid).
 */
export function PrimaryButton({
  title,
  onPress,
  icon,
  iconPosition = "start",
  tone = "default",
  disabled = false,
  loading = false,
  accessibilityLabel,
  style,
  testID,
}: BaseButtonProps) {
  const colors = useColors();
  const isDisabled = disabled || loading;
  const backgroundColor = tone === "danger" ? colors.errorSolid : colors.primary;
  const foregroundColor = tone === "danger" ? colors.onError : colors.onPrimary;

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: sizing.buttonHeight,
          height: sizing.buttonHeight,
          borderRadius: sizing.controlRadius,
          paddingHorizontal: sizing.buttonPaddingX,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: spacing.sm,
          backgroundColor,
          opacity: isDisabled ? 0.48 : pressed ? 0.84 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={foregroundColor} />
      ) : (
        <>
          {icon && iconPosition === "start" ? (
            <Ionicons name={icon} size={sizing.iconSizeSm} color={foregroundColor} />
          ) : null}
          <Text
            numberOfLines={1}
            style={[typography.button, { color: foregroundColor, flexShrink: 1 }]}
          >
            {title}
          </Text>
          {icon && iconPosition === "end" ? (
            <Ionicons name={icon} size={sizing.iconSizeSm} color={foregroundColor} />
          ) : null}
        </>
      )}
    </Pressable>
  );
}

/**
 * Unified secondary action button.
 * Fixed height (52) and radius (14) on white/dark surface with neutral border and forest text.
 */
export function SecondaryButton({
  title,
  onPress,
  icon,
  iconPosition = "start",
  tone = "default",
  disabled = false,
  loading = false,
  accessibilityLabel,
  style,
  testID,
}: BaseButtonProps) {
  const colors = useColors();
  const isDisabled = disabled || loading;
  const foregroundColor = tone === "danger" ? colors.error : colors.primaryText;
  const borderColor = tone === "danger" ? colors.error : colors.border;

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: sizing.buttonHeight,
          height: sizing.buttonHeight,
          borderRadius: sizing.controlRadius,
          paddingHorizontal: sizing.buttonPaddingX,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: spacing.sm,
          backgroundColor: pressed ? colors.surfaceSecondary : colors.surface,
          borderWidth: 1,
          borderColor,
          opacity: isDisabled ? 0.48 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={foregroundColor} />
      ) : (
        <>
          {icon && iconPosition === "start" ? (
            <Ionicons name={icon} size={sizing.iconSizeSm} color={foregroundColor} />
          ) : null}
          <Text
            numberOfLines={1}
            style={[typography.button, { color: foregroundColor, flexShrink: 1 }]}
          >
            {title}
          </Text>
          {icon && iconPosition === "end" ? (
            <Ionicons name={icon} size={sizing.iconSizeSm} color={foregroundColor} />
          ) : null}
        </>
      )}
    </Pressable>
  );
}
