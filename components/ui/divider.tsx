import { View, type StyleProp, type ViewStyle } from "react-native";

import { useColors } from "@/hooks/use-colors";
import { sizing } from "@/theme";

export interface DividerProps {
  orientation?: "horizontal" | "vertical";
  /** Optional symmetric margin perpendicular to the divider line. */
  inset?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Hairline separator using the neutral theme border token.
 */
export function Divider({
  orientation = "horizontal",
  inset = 0,
  style,
}: DividerProps) {
  const colors = useColors();

  return (
    <View
      accessibilityRole="none"
      style={[
        orientation === "horizontal"
          ? {
              height: sizing.dividerThickness,
              width: "100%",
              backgroundColor: colors.border,
              marginVertical: inset,
            }
          : {
              width: sizing.dividerThickness,
              height: "100%",
              backgroundColor: colors.border,
              marginHorizontal: inset,
            },
        style,
      ]}
    />
  );
}
