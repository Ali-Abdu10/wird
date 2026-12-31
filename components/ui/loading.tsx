import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Platform,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { useColors } from "@/hooks/use-colors";
import { radii, spacing, typography } from "@/theme";

export interface SkeletonProps {
  height?: number;
  width?: ViewStyle["width"];
  borderRadius?: number;
  animated?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Subtle loading placeholder skeleton synchronized with surfaceSecondary tokens.
 */
export function Skeleton({
  height = 16,
  width = "100%",
  borderRadius = radii.control,
  animated = true,
  style,
}: SkeletonProps) {
  const colors = useColors();
  const [opacity] = useState(() => new Animated.Value(0.65));

  useEffect(() => {
    if (!animated) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 750,
          useNativeDriver: Platform.OS !== "web",
        }),
        Animated.timing(opacity, {
          toValue: 0.55,
          duration: 750,
          useNativeDriver: Platform.OS !== "web",
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [animated, opacity]);

  return (
    <Animated.View
      accessibilityRole="none"
      style={[
        {
          height,
          width,
          borderRadius,
          backgroundColor: colors.surfaceSecondary,
          opacity: animated ? opacity : 1,
        },
        style,
      ]}
    />
  );
}

export interface LoadingViewProps {
  label?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Centered loading indicator for screen-level hydration and session states.
 */
export function LoadingView({ label, style }: LoadingViewProps) {
  const colors = useColors();

  return (
    <View
      accessibilityRole="progressbar"
      style={[
        {
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          gap: spacing.md,
          padding: spacing.xxl,
        },
        style,
      ]}
    >
      <ActivityIndicator size="small" color={colors.primaryText} />
      {label ? (
        <Text style={[typography.caption, { color: colors.textSecondary, textAlign: "center" }]}>
          {label}
        </Text>
      ) : null}
    </View>
  );
}
