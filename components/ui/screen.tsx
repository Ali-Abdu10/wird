import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";

import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";
import { sizing, spacing } from "@/theme";

export interface ScreenProps {
  children: React.ReactNode;
  /** Enable vertical scrolling with consistent bottom spacing. Defaults to true. */
  scroll?: boolean;
  /** Apply centralized horizontal screen padding (22) and top spacing. Defaults to true. */
  padded?: boolean;
  /** Safe area edges to inset. Bottom is typically handled by the tab bar. */
  edges?: Edge[];
  /** Wrap content in a KeyboardAvoidingView for form-heavy screens. */
  keyboardAvoiding?: boolean;
  /** Optional style for the outer safe-area background wrapper. */
  style?: StyleProp<ViewStyle>;
  /** Optional style for the inner content container. */
  contentStyle?: StyleProp<ViewStyle>;
  /** Extra ScrollView props when `scroll` is enabled. */
  scrollViewProps?: Omit<ScrollViewProps, "contentContainerStyle">;
}

/**
 * Unified screen & safe-area container enforcing background tokens,
 * centralized horizontal padding (22), and live RTL/LTR direction.
 */
export function Screen({
  children,
  scroll = true,
  padded = true,
  edges = ["top", "left", "right"],
  keyboardAvoiding = false,
  style,
  contentStyle,
  scrollViewProps,
}: ScreenProps) {
  const colors = useColors();
  const { direction } = useLocalization();

  const innerStyle: ViewStyle = {
    flex: scroll ? undefined : 1,
    flexGrow: scroll ? 1 : undefined,
    direction,
    paddingHorizontal: padded ? sizing.screenPaddingX : 0,
    paddingTop: padded ? spacing.screenTop : 0,
    paddingBottom: padded && !scroll ? spacing.md : 0,
  };

  const body = scroll ? (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        { flexGrow: 1, paddingBottom: spacing.screenBottom },
        contentStyle,
      ]}
      {...scrollViewProps}
    >
      <View style={innerStyle}>{children}</View>
    </ScrollView>
  ) : (
    <View style={[innerStyle, contentStyle]}>{children}</View>
  );

  const wrappedBody = keyboardAvoiding ? (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {body}
    </KeyboardAvoidingView>
  ) : (
    body
  );

  return (
    <View style={[{ flex: 1, backgroundColor: colors.background }, style]}>
      <SafeAreaView edges={edges} style={{ flex: 1 }}>
        {wrappedBody}
      </SafeAreaView>
    </View>
  );
}
