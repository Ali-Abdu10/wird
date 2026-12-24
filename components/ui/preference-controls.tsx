import { Pressable, Text, View } from "react-native";

import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";
import { useThemeContext, type ThemePreference } from "@/lib/theme-provider";

export function PreferenceControls() {
  const { language, setLanguage } = useLocalization();
  const { themePreference, setThemePreference } = useThemeContext();
  const colors = useColors();
  const isAr = language === "ar";

  const themeOptions: { value: ThemePreference; label: string }[] = [
    { value: "system", label: isAr ? "النظام" : "System" },
    { value: "light", label: isAr ? "فاتح" : "Light" },
    { value: "dark", label: isAr ? "داكن" : "Dark" },
  ];

  return (
    <View className="gap-5">
      <View className="gap-2.5">
        <Text className="text-sm font-bold text-foreground">
          {isAr ? "اللغة" : "Language"}
        </Text>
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
      </View>

      <View className="gap-2.5">
        <Text className="text-sm font-bold text-foreground">
          {isAr ? "المظهر" : "Appearance"}
        </Text>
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
