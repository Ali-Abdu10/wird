import { Pressable, Text, View } from "react-native";

import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";
import { useThemeContext, type ThemePreference } from "@/lib/theme-provider";
import { radii, spacing, typography } from "@/theme";

export function PreferenceControls() {
  const { language, isRTL, setLanguage } = useLocalization();
  const { themePreference, setThemePreference } = useThemeContext();
  const colors = useColors();
  const isAr = language === "ar";
  const textAlign = isRTL ? "right" : "left";
  const writingDirection = isRTL ? "rtl" : "ltr";

  const themeOptions: { value: ThemePreference; label: string }[] = [
    { value: "system", label: isAr ? "النظام" : "System" },
    { value: "light", label: isAr ? "فاتح" : "Light" },
    { value: "dark", label: isAr ? "داكن" : "Dark" },
  ];

  return (
    <View style={{ gap: spacing.xl }}>
      <View style={{ gap: spacing.sm + 2 }}>
        <Text
          style={[
            typography.label,
            { color: colors.textPrimary, textAlign, writingDirection },
          ]}
        >
          {isAr ? "اللغة" : "Language"}
        </Text>
        <View
          style={{
            flexDirection: "row",
            gap: spacing.xs + 2,
            borderRadius: radii.control,
            padding: spacing.xs + 2,
            backgroundColor: colors.surfaceSecondary,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <SegmentButton
            label="English"
            active={language === "en"}
            onPress={() => setLanguage("en")}
          />
          <SegmentButton
            label="العربية"
            active={language === "ar"}
            onPress={() => setLanguage("ar")}
          />
        </View>
      </View>

      <View style={{ gap: spacing.sm + 2 }}>
        <Text
          style={[
            typography.label,
            { color: colors.textPrimary, textAlign, writingDirection },
          ]}
        >
          {isAr ? "المظهر" : "Appearance"}
        </Text>
        <View
          style={{
            flexDirection: "row",
            gap: spacing.xs + 2,
            borderRadius: radii.control,
            padding: spacing.xs + 2,
            backgroundColor: colors.surfaceSecondary,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          {themeOptions.map((option) => (
            <SegmentButton
              key={option.value}
              label={option.label}
              active={themePreference === option.value}
              onPress={() => setThemePreference(option.value)}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

function SegmentButton({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const colors = useColors();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 42,
        borderRadius: radii.sm,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: spacing.sm + 2,
        backgroundColor: active ? colors.primary : "transparent",
        opacity: pressed ? 0.82 : 1,
      })}
    >
      <Text
        style={[
          typography.label,
          {
            fontSize: 13,
            color: active ? colors.onPrimary : colors.textPrimary,
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}
