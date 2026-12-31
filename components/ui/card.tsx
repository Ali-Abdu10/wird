import { View, type StyleProp, type ViewProps, type ViewStyle } from "react-native";

import { useColors, useThemeTokens } from "@/hooks/use-colors";
import { sizing } from "@/theme";

export type CardVariant = "default" | "elevated" | "subtle";

export interface CardProps extends ViewProps {
  children: React.ReactNode;
  variant?: CardVariant;
  /** Disable inner padding when rendering full-bleed rows (e.g. ListItem stacks). */
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Unified surface card.
 * Always white (#FFFFFF) in light mode and #19231E in dark mode for primary variants;
 * never uses dark green fills for content or forms.
 */
export function Card({
  children,
  variant = "default",
  padded = true,
  style,
  ...props
}: CardProps) {
  const colors = useColors();
  const { elevation } = useThemeTokens();

  const backgroundColor =
    variant === "subtle" ? colors.surfaceSecondary : colors.surface;
  const shadowStyle = variant === "elevated" ? elevation("subtle") : {};

  return (
    <View
      {...props}
      style={[
        {
          backgroundColor,
          borderColor: colors.border,
          borderWidth: 1,
          borderRadius: sizing.cardRadius,
          padding: padded ? sizing.cardPadding : 0,
        },
        shadowStyle,
        style,
      ]}
    >
      {children}
    </View>
  );
}
