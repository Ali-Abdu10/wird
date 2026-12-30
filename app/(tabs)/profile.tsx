import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import { PreferenceControls } from "@/components/ui/preference-controls";
import {
  Avatar,
  Card,
  InputField,
  PrimaryButton,
  SecondaryButton,
  SectionHeader,
} from "@/components/ui/wird-ui";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import { shortInitials } from "@/lib/format";
import { useLocalization } from "@/lib/localization-provider";
import { deleteAccount } from "@/services/supabase/auth";
import { getMyDashboard } from "@/services/supabase/wird";

type SettingItem = {
  icon: keyof typeof Ionicons.glyphMap;
  labelAr: string;
  labelEn: string;
  onPress: () => void;
};

export default function ProfileScreen() {
  const { profile, session, logout, status } = useAuth();
  const { language, isRTL } = useLocalization();
  const isAr = language === "ar";
  const colors = useColors();

  const [stats, setStats] = useState<{
    streak: number;
    groups: number;
    friends: number;
  } | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [confirmWord, setConfirmWord] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!profile) return;
      let active = true;
      void getMyDashboard().then((result) => {
        if (!active || result.error || !result.data) return;
        setStats({
          streak: result.data.stats.currentStreak,
          groups: result.data.stats.groupsCount,
          friends: result.data.stats.friendsCount,
        });
      });
      return () => {
        active = false;
      };
    }, [profile]),
  );

  const signOut = async () => {
    await logout();
    router.replace("/(auth)/welcome" as never);
  };

  const requiredConfirm = isAr ? "حذف" : "DELETE";
  const canConfirmDelete =
    confirmWord.trim().toUpperCase() === requiredConfirm.toUpperCase();

  const handleDeleteAccount = async () => {
    if (!profile || !canConfirmDelete || deleting) return;
    setDeleting(true);
    setDeleteError(null);
    const result = await deleteAccount(profile.id);
    setDeleting(false);
    if (result.error) {
      setDeleteError(result.error);
      return;
    }
    setShowDeleteModal(false);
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
      icon: "alarm-outline",
      labelAr: "التذكير اليومي",
      labelEn: "Daily reminders",
      onPress: () => router.push("/notification-settings" as never),
    },
    {
      icon: "lock-closed-outline",
      labelAr: "الخصوصية",
      labelEn: "Privacy",
      onPress: () => router.push("/privacy" as never),
    },
    {
      icon: "information-circle-outline",
      labelAr: "عن تطبيق وِرد",
      labelEn: "About WIRD",
      onPress: () => router.push("/about" as never),
    },
  ];

  return (
    <AppScreen>
      <View className="gap-6">
        {/* Profile Header Card */}
        <Card variant="hero" className="items-center gap-3 py-7">
          <Avatar
            initials={shortInitials(profile.id, profile.displayName)}
            color={colors.primary}
            size={84}
            imageUrl={profile.avatarUrl}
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
            <Text className="text-xs text-muted">{profile.timezone}</Text>
          </View>
        </Card>

        {/* Live Stats Row */}
        <View className="flex-row gap-3">
          <Stat
            value={stats ? String(stats.streak) : "—"}
            label={isAr ? "أيام متتالية" : "day streak"}
          />
          <Stat
            value={stats ? String(stats.groups) : "—"}
            label={isAr ? "مجموعات" : "groups"}
          />
          <Stat
            value={stats ? String(stats.friends) : "—"}
            label={isAr ? "أصدقاء" : "friends"}
          />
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
                accessibilityRole="button"
                onPress={setting.onPress}
                style={({ pressed }) => [
                  {
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 12,
                    paddingVertical: 14,
                    paddingHorizontal: 12,
                    borderRadius: 16,
                    backgroundColor: pressed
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
                <Ionicons
                  name={isRTL ? "chevron-back" : "chevron-forward"}
                  size={19}
                  color={colors.muted}
                />
              </Pressable>
            ))}
          </Card>
        </View>

        <View className="gap-3">
          <PrimaryButton
            title={isAr ? "تسجيل الخروج" : "Log out"}
            icon="log-out-outline"
            onPress={() => void signOut()}
          />
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setConfirmWord("");
              setDeleteError(null);
              setShowDeleteModal(true);
            }}
            className="items-center py-3"
          >
            <Text className="text-sm font-bold text-error">
              {isAr ? "حذف الحساب نهائيًا" : "Delete account permanently"}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Delete Account Confirmation Modal */}
      <Modal
        visible={showDeleteModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDeleteModal(false)}
      >
        <View
          style={{ direction: isRTL ? "rtl" : "ltr" }}
          className="flex-1 items-center justify-center bg-black/55 p-6"
        >
          <Card className="w-full max-w-sm gap-4 p-6">
            <View className="flex-row items-center gap-2.5">
              <Ionicons name="warning-outline" size={24} color={colors.error} />
              <Text className="text-xl font-bold text-foreground">
                {isAr ? "حذف الحساب" : "Delete account"}
              </Text>
            </View>
            <Text className="text-sm leading-5 text-muted">
              {isAr
                ? `سيؤدي هذا إلى حذف حسابك وصداقاتك وسجل إتماماتك نهائيًا دون إمكانية التراجع. لتأكيد ذلك اكتب «${requiredConfirm}».`
                : `This permanently deletes your account, friendships, and completion history and cannot be undone. Type "${requiredConfirm}" to confirm.`}
            </Text>
            <InputField
              label={
                isAr
                  ? `اكتب «${requiredConfirm}» للتأكيد`
                  : `Type "${requiredConfirm}" to confirm`
              }
              value={confirmWord}
              onChangeText={setConfirmWord}
              autoCapitalize="characters"
              placeholder={requiredConfirm}
            />
            {deleteError ? (
              <Text className="rounded-2xl bg-error/10 p-3 text-sm text-error">
                {deleteError}
              </Text>
            ) : null}
            <View className="flex-row gap-3">
              <View className="flex-1">
                <SecondaryButton
                  title={isAr ? "إلغاء" : "Cancel"}
                  compact
                  onPress={() => setShowDeleteModal(false)}
                />
              </View>
              <View className="flex-1">
                <Pressable
                  accessibilityRole="button"
                  disabled={!canConfirmDelete || deleting}
                  onPress={() => void handleDeleteAccount()}
                  style={{
                    minHeight: 44,
                    borderRadius: 14,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: colors.error,
                    opacity: !canConfirmDelete || deleting ? 0.45 : 1,
                  }}
                >
                  <Text className="text-[15px] font-bold text-white">
                    {deleting
                      ? isAr
                        ? "جارٍ الحذف…"
                        : "Deleting…"
                      : isAr
                        ? "حذف الحساب"
                        : "Delete"}
                  </Text>
                </Pressable>
              </View>
            </View>
          </Card>
        </View>
      </Modal>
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
