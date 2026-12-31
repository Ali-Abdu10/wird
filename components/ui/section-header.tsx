import { Link, type Href } from "expo-router";
import { Pressable, Text, View, type StyleProp, type ViewStyle } from "react-native";

import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";
import { spacing, typography } from "@/theme";

export interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  /** Optional static metadata label shown on the trailing edge. */
  meta?: string;
  /** Optional interactive link/button label on the trailing edge. */
  actionLabel?: string;
  href?: Href | string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Unified section header with RTL/LTR-aligned title and accessible action trigger.
 */
export function SectionHeader({
  title,
  subtitle,
  meta,
  actionLabel,
  href,
  onAction,
  style,
}: SectionHeaderProps) {
  const colors = useColors();
  const { isRTL } = useLocalization();
  const textAlign = isRTL ? "right" : "left";
  const writingDirection = isRTL ? "rtl" : "ltr";

  return (
    <View
      style={[
        {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: spacing.md,
          marginBottom: spacing.md,
        },
        style,
      ]}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text
          style={[
            typography.sectionTitle,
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

      {actionLabel && href ? (
        <Link href={href as never} asChild>
          <Pressable
            accessibilityRole="link"
            hitSlop={8}
            style={({ pressed }) => ({ opacity: pressed ? 0.65 : 1 })}
          >
            <Text style={[typography.label, { color: colors.primaryText }]}>
              {actionLabel}
            </Text>
          </Pressable>
        </Link>
      ) : actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={onAction}
          style={({ pressed }) => ({ opacity: pressed ? 0.65 : 1 })}
        >
          <Text style={[typography.label, { color: colors.primaryText }]}>
            {actionLabel}
          </Text>
        </Pressable>
      ) : meta ? (
        <Text style={[typography.caption, { color: colors.textSecondary, fontWeight: "600" }]}>
          {meta}
        </Text>
      ) : null}
    </View>
  );
}
