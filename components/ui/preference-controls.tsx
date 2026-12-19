import { Pressable, Text, View } from "react-native";

import { useLocalization } from "@/lib/localization-provider";
import { useThemeContext, type ThemePreference } from "@/lib/theme-provider";

export function PreferenceControls() {
  const { language, setLanguage } = useLocalization();
  const { themePreference, setThemePreference } = useThemeContext();
  const options: { value: ThemePreference; label: string }[] = [
    { value: "system", label: "System" },
    { value: "light", label: "Light" },
    { value: "dark", label: "Dark" },
  ];
  return <View className="gap-5"><View className="gap-2"><Text className="text-sm font-bold text-foreground">Language</Text><View className="flex-row gap-2"><PreferenceButton label="English" active={language === "en"} onPress={() => setLanguage("en")} /><PreferenceButton label="العربية" active={language === "ar"} onPress={() => setLanguage("ar")} /></View></View><View className="gap-2"><Text className="text-sm font-bold text-foreground">Appearance</Text><View className="flex-row gap-2">{options.map((option) => <PreferenceButton key={option.value} label={option.label} active={themePreference === option.value} onPress={() => setThemePreference(option.value)} />)}</View></View></View>;
}

function PreferenceButton({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return <Pressable onPress={onPress} className={`rounded-xl border px-3 py-2 ${active ? "border-primary bg-primary" : "border-border bg-background"}`}><Text className={`text-xs font-bold ${active ? "text-background" : "text-foreground"}`}>{label}</Text></Pressable>;
}
