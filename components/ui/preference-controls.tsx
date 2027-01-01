import { Pressable, Switch, Text, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";

import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";
import { useThemeContext, type ThemePreference } from "@/lib/theme-provider";
import { radii, spacing, typography } from "@/theme";

const SHOW_GREGORIAN_DATE_KEY = "wird.showGregorianDate";

export function PreferenceControls() {
  const { language, isRTL, setLanguage } = useLocalization();
  const { themePreference, setThemePreference } = useThemeContext();
  const colors = useColors();
  const isAr = language === "ar";
  const textAlign = isRTL ? "right" : "left";
  const writingDirection = isRTL ? "rtl" : "ltr";
  const [showGregorianDate, setShowGregorianDate] = useState(false);

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(SHOW_GREGORIAN_DATE_KEY)
      .then((value) => {
        if (active) setShowGregorianDate(value === "true");
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const updateGregorianDatePreference = (enabled: boolean) => {
    setShowGregorianDate(enabled);
    void AsyncStorage.setItem(SHOW_GREGORIAN_DATE_KEY, String(enabled));
  };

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
          {isAr ? "التاريخ الميلادي" : "Gregorian date"}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md }}>
          <Text style={[typography.body, { color: colors.textSecondary, flex: 1, textAlign, writingDirection }]}>
            {isAr ? "إظهار التاريخ الميلادي بجانب الهجري في الصفحة الرئيسية" : "Show the Gregorian date alongside the Hijri date on the home screen"}
          </Text>
          <Switch
            value={showGregorianDate}
            onValueChange={updateGregorianDatePreference}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor={colors.surface}
            accessibilityLabel={isAr ? "عرض التاريخ الميلادي" : "Show Gregorian date"}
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
