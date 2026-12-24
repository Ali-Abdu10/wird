import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import { PreferenceControls } from "@/components/ui/preference-controls";
import {
  Avatar,
  Card,
  PrimaryButton,
  SectionHeader,
} from "@/components/ui/wird-ui";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import { useLocalization } from "@/lib/localization-provider";

type SettingItem = {
  icon: keyof typeof Ionicons.glyphMap;
  labelAr: string;
  labelEn: string;
  onPress?: () => void;
};

export default function ProfileScreen() {
  const { profile, session, logout, status } = useAuth();
  const { language, isRTL } = useLocalization();
  const isAr = language === "ar";
  const colors = useColors();

  const signOut = async () => {
    await logout();
    router.replace("/(auth)/welcome" as never);
  };

  if (!profile) {
    return (
      <AppScreen>
        <View className="flex-1 justify-center gap-4">
          <Text className="text-3xl font-bold text-foreground">
            {isAr ? "الملف الشخصي غير متاح" : "Profile unavailable"}
          </Text>
          <Text className="text-base leading-7 text-muted">
            {status === "missing_config"
              ? isAr
                ? "اربط مشروع Supabase مصرح به لتحميل ملفك الشخصي."
                : "Connect an authorized Supabase development project to load your profile."
              : isAr
                ? "جارٍ تحميل ملفك الشخصي أو تعذّر العثور عليه."
                : "Your profile is still loading or could not be found."}
          </Text>
        </View>
      </AppScreen>
    );
  }

  const settings: SettingItem[] = [
    {
      icon: "person-outline",
      labelAr: "تعديل الملف الشخصي",
      labelEn: "Edit profile",
      onPress: () => router.push("/(tabs)/profile-edit" as never),
    },
    {
      icon: "notifications-outline",
      labelAr: "الإشعارات",
      labelEn: "Notifications",
      onPress: () => router.push("/notifications" as never),
    },
    {
      icon: "lock-closed-outline",
      labelAr: "الخصوصية",
      labelEn: "Privacy",
    },
    {
      icon: "information-circle-outline",
      labelAr: "عن تطبيق وِرد",
      labelEn: "About WIRD",
    },
  ];

  return (
    <AppScreen>
      <View className="gap-6">
        {/* Profile Header Card */}
        <Card variant="hero" className="items-center gap-3 py-7">
          <Avatar
            initials={profile.displayName.slice(0, 2).toUpperCase()}
            color={colors.primary}
            size={84}
          />
          <View className="items-center gap-1">
            <Text className="text-2xl font-bold text-foreground">
              {profile.displayName}
            </Text>
            <Text className="text-sm font-semibold text-primary">
              @{profile.username}
            </Text>
            {session?.user.email ? (
              <Text className="text-xs text-muted">{session.user.email}</Text>
            ) : null}
          </View>
        </Card>

        {/* Stats Row */}
        <View className="flex-row gap-3">
          <Stat value="12" label={isAr ? "أيام متتالية" : "day streak"} />
          <Stat value="3" label={isAr ? "مجموعات" : "groups"} />
          <Stat value="8" label={isAr ? "أصدقاء" : "friends"} />
        </View>

        {/* Preferences Card */}
        <Card variant="elevated" className="gap-4">
          <SectionHeader title={isAr ? "التفضيلات" : "Preferences"} />
          <PreferenceControls />
        </Card>

        {/* Account Section */}
        <View>
          <SectionHeader title={isAr ? "الحساب" : "Account"} />
          <Card className="p-2">
            {settings.map((setting, idx) => (
              <Pressable
                key={setting.labelEn}
                accessibilityRole={setting.onPress ? "button" : "text"}
                disabled={!setting.onPress}
                onPress={setting.onPress}
                style={({ pressed }) => [
                  {
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 12,
                    paddingVertical: 14,
                    paddingHorizontal: 12,
                    borderRadius: 16,
                    backgroundColor:
                      pressed && setting.onPress
                        ? colors.surfaceMuted
                        : "transparent",
                    borderTopWidth: idx > 0 ? 1 : 0,
                    borderTopColor: colors.border,
                  },
                ]}
              >
                <View
                  style={{ backgroundColor: `${colors.primary}14` }}
                  className="h-10 w-10 items-center justify-center rounded-xl"
                >
                  <Ionicons name={setting.icon} size={19} color={colors.primary} />
                </View>
                <Text className="flex-1 text-[15px] font-bold text-foreground">
                  {isAr ? setting.labelAr : setting.labelEn}
                </Text>
                {setting.onPress ? (
                  <Ionicons
                    name={isRTL ? "chevron-back" : "chevron-forward"}
                    size={19}
                    color={colors.muted}
                  />
                ) : null}
              </Pressable>
            ))}
          </Card>
        </View>

        <PrimaryButton
          title={isAr ? "تسجيل الخروج" : "Log out"}
          icon="log-out-outline"
          onPress={() => void signOut()}
        />
      </View>
    </AppScreen>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <Card variant="elevated" className="flex-1 items-center gap-1 p-3.5">
      <Text className="text-2xl font-bold text-primary">{value}</Text>
      <Text className="text-[11px] font-semibold text-muted">{label}</Text>
    </Card>
  );
}
