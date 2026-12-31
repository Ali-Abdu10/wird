import { router } from "expo-router";
import { Text, View, type StyleProp, type ViewStyle } from "react-native";

import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";
import { spacing, typography } from "@/theme";
import { IconButton, type IconButtonVariant, type IconName } from "./icon-button";

export interface ScreenHeaderProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  /** Shows an RTL-aware back button on the leading edge. */
  showBack?: boolean;
  onBack?: () => void;
  backLabel?: string;
  /** Optional custom leading element (e.g. brand mark). */
  leading?: React.ReactNode;
  /** Optional trailing custom element (overrides actionIcon). */
  trailing?: React.ReactNode;
  /** Optional trailing IconButton shortcut. */
  actionIcon?: IconName;
  actionLabel?: string;
  actionVariant?: IconButtonVariant;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Unified RTL/LTR-aware screen header with consistent hierarchy and 44x44 controls.
 */
export function ScreenHeader({
  eyebrow,
  title,
  subtitle,
  showBack = false,
  onBack,
  backLabel,
  leading,
  trailing,
  actionIcon,
  actionLabel,
  actionVariant = "surface",
  onAction,
  style,
}: ScreenHeaderProps) {
  const colors = useColors();
  const { isRTL, language } = useLocalization();
  const textAlign = isRTL ? "right" : "left";
  const writingDirection = isRTL ? "rtl" : "ltr";

  const handleBack = onBack ?? (() => router.back());
  const resolvedBackLabel = backLabel ?? (language === "ar" ? "رجوع" : "Back");

  return (
    <View
      style={[
        {
          flexDirection: "row",
          alignItems: subtitle ? "flex-start" : "center",
          justifyContent: "space-between",
          gap: spacing.md,
        },
        style,
      ]}
    >
      <View
        style={{
          flex: 1,
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.md,
        }}
      >
        {showBack ? (
          <IconButton
            icon={isRTL ? "arrow-forward" : "arrow-back"}
            accessibilityLabel={resolvedBackLabel}
            onPress={handleBack}
          />
        ) : (
          leading ?? null
        )}
        <View style={{ flex: 1, gap: spacing.xs / 2 }}>
          {eyebrow ? (
            <Text
              style={[
                typography.eyebrow,
                {
                  color: colors.primaryText,
                  textAlign,
                  writingDirection,
                  letterSpacing: isRTL ? 0 : 1.5,
                  textTransform: isRTL ? "none" : "uppercase",
                },
              ]}
            >
              {eyebrow}
            </Text>
          ) : null}
          <Text
            style={[
              typography.screenTitle,
              { color: colors.textPrimary, textAlign, writingDirection },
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
      </View>

      {trailing ? (
        trailing
      ) : actionIcon && onAction ? (
        <IconButton
          icon={actionIcon}
          variant={actionVariant}
          accessibilityLabel={actionLabel ?? actionIcon}
          onPress={onAction}
        />
      ) : null}
    </View>
  );
}
