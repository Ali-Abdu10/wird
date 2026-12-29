import { Platform, Pressable, Text, View } from "react-native";

import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";
import { useThemeContext, type ThemePreference } from "@/lib/theme-provider";

export function PreferenceControls() {
  const { language, setLanguage, needsRestart, t } = useLocalization();
  const { themePreference, setThemePreference } = useThemeContext();
  const colors = useColors();

  const themeOptions: { value: ThemePreference; label: string }[] = [
    { value: "system", label: t("common.themeSystem") },
    { value: "light", label: t("common.themeLight") },
    { value: "dark", label: t("common.themeDark") },
  ];

  return (
    <View className="gap-5">
      <View className="gap-2.5">
        <Text className="text-sm font-bold text-foreground">{t("common.language")}</Text>
        <View
          style={{ backgroundColor: colors.surfaceMuted }}
          className="flex-row gap-1.5 rounded-2xl p-1.5"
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
        {needsRestart && Platform.OS !== "web" ? (
          <Text className="text-xs leading-5 text-primary">{t("common.rtlRestartNotice")}</Text>
        ) : null}
      </View>

      <View className="gap-2.5">
        <Text className="text-sm font-bold text-foreground">{t("common.appearance")}</Text>
        <View
          style={{ backgroundColor: colors.surfaceMuted }}
          className="flex-row gap-1.5 rounded-2xl p-1.5"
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
      style={({ pressed }) => [
        {
          flex: 1,
          minHeight: 40,
          borderRadius: 12,
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: 10,
          backgroundColor: active ? colors.primary : "transparent",
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      <Text
        style={{
          color: active ? colors.background : colors.foreground,
          fontSize: 13,
          fontWeight: "700",
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
