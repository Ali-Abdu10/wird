import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, View, type StyleProp, type ViewStyle } from "react-native";

import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";
import { radii, sizing, spacing, typography } from "@/theme";
import type { IconName } from "./icon-button";

export interface ListItemProps {
  title: string;
  subtitle?: string;
  /** Optional leading icon rendered inside a calm secondary-surface tile. */
  leadingIcon?: IconName;
  /** Custom leading element (e.g. Avatar). Overrides `leadingIcon`. */
  leading?: React.ReactNode;
  /** Optional trailing element (e.g. Badge, Button, or status icon). */
  trailing?: React.ReactNode;
  /** Show an RTL-aware disclosure chevron on the trailing edge. */
  showChevron?: boolean;
  /** Highlight row as selected using primarySoft tint. */
  selected?: boolean;
  /** Render a top hairline border to separate stacked rows inside a Card. */
  divider?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Unified list row component for settings, members, notifications, activity, and pickers.
 */
export function ListItem({
  title,
  subtitle,
  leadingIcon,
  leading,
  trailing,
  showChevron = false,
  selected = false,
  divider = false,
  disabled = false,
  onPress,
  accessibilityLabel,
  style,
}: ListItemProps) {
  const colors = useColors();
  const { isRTL } = useLocalization();
  const textAlign = isRTL ? "right" : "left";
  const writingDirection = isRTL ? "rtl" : "ltr";

  const content = (pressed: boolean) => (
    <View
      style={[
        {
          minHeight: sizing.minTouchTarget + spacing.md,
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.md,
          paddingVertical: spacing.md,
          paddingHorizontal: spacing.lg,
          borderRadius: selected || pressed ? radii.control : 0,
          backgroundColor: selected
            ? colors.primarySoft
            : pressed
              ? colors.surfaceSecondary
              : "transparent",
          borderTopWidth: divider ? sizing.dividerThickness : 0,
          borderTopColor: colors.border,
          opacity: disabled ? 0.5 : 1,
        },
        style,
      ]}
    >
      {leading ? (
        leading
      ) : leadingIcon ? (
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: radii.sm + 2,
            backgroundColor: selected ? colors.surface : colors.surfaceSecondary,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Ionicons
            name={leadingIcon}
            size={sizing.iconSizeMd}
            color={selected ? colors.primaryText : colors.textPrimary}
          />
        </View>
      ) : null}

      <View style={{ flex: 1, gap: 2 }}>
        <Text
          style={[
            typography.bodyStrong,
            {
              color: selected ? colors.primaryText : colors.textPrimary,
              textAlign,
              writingDirection,
            },
          ]}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            style={[
              typography.caption,
              { color: colors.textSecondary, textAlign, writingDirection },
            ]}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>

      {trailing ?? null}

      {showChevron ? (
        <Ionicons
          name={isRTL ? "chevron-back" : "chevron-forward"}
          size={18}
          color={colors.textSecondary}
        />
      ) : null}
    </View>
  );

  if (!onPress) {
    return content(false);
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
    >
      {({ pressed }) => content(pressed)}
    </Pressable>
  );
}
