import { Ionicons } from "@expo/vector-icons";
import { ActivityIndicator, Pressable, type StyleProp, type ViewStyle } from "react-native";

import { useColors } from "@/hooks/use-colors";
import { sizing } from "@/theme";

export type IconName = keyof typeof Ionicons.glyphMap;
export type IconButtonVariant = "surface" | "filled" | "ghost";

export interface IconButtonProps {
  icon: IconName;
  onPress?: () => void;
  accessibilityLabel: string;
  variant?: IconButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  iconSize?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Unified 44x44 icon button aligned to the centralized control radius (14).
 */
export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  variant = "surface",
  disabled = false,
  loading = false,
  iconSize = sizing.iconSizeMd,
  style,
  testID,
}: IconButtonProps) {
  const colors = useColors();
  const isDisabled = disabled || loading;

  const backgroundColor =
    variant === "filled"
      ? colors.primary
      : variant === "ghost"
        ? "transparent"
        : colors.surface;

  const borderColor = variant === "surface" ? colors.border : "transparent";
  const iconColor = variant === "filled" ? colors.onPrimary : colors.textPrimary;

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          width: sizing.iconButtonSize,
          height: sizing.iconButtonSize,
          borderRadius: sizing.controlRadius,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor,
          borderWidth: variant === "surface" ? 1 : 0,
          borderColor,
          opacity: isDisabled ? 0.45 : pressed ? 0.72 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={iconColor} />
      ) : (
        <Ionicons name={icon} size={iconSize} color={iconColor} />
      )}
    </Pressable>
  );
}
