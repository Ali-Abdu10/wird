import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";

import {
  Avatar,
  Card,
  ConfirmDialog,
  FeedbackBanner,
  ListItem,
  PreferenceControls,
  PrimaryButton,
  Screen,
  SectionHeader,
  TextInputField,
} from "@/components/ui";
import { ReminderCard } from "@/components/reminders/reminder-card";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import { shortInitials } from "@/lib/format";
import { useLocalization } from "@/lib/localization-provider";
import { deleteAccount } from "@/services/supabase/auth";
import { getMyDashboard } from "@/services/supabase/wird";
import { spacing, typography } from "@/theme";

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
      <Screen>
        <View style={{ flex: 1, justifyContent: "center", gap: spacing.lg }}>
          <Text
            style={[
              typography.screenTitle,
              {
                color: colors.textPrimary,
                textAlign: isRTL ? "right" : "left",
              },
            ]}
          >
            {isAr ? "الملف الشخصي غير متاح" : "Profile unavailable"}
          </Text>
          <Text
            style={[
              typography.body,
              {
                color: colors.textSecondary,
                textAlign: isRTL ? "right" : "left",
              },
            ]}
          >
            {status === "missing_config"
              ? isAr
                ? "اربط مشروع Supabase مصرح به لتحميل ملفك الشخصي."
                : "Connect an authorized Supabase development project to load your profile."
              : isAr
                ? "جارٍ تحميل ملفك الشخصي أو تعذّر العثور عليه."
                : "Your profile is still loading or could not be found."}
          </Text>
        </View>
      </Screen>
    );
  }

  const settings: SettingItem[] = [
    {
      icon: "person-outline",
      labelAr: "تعديل الملف الشخصي",
      labelEn: "Edit profile",
      onPress: () => router.push("/profile-edit" as never),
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
    <Screen>
      <View style={{ gap: spacing.xxl }}>
        <Card
          style={{
            alignItems: "center",
            gap: spacing.md,
            paddingVertical: spacing.xxl + spacing.xs,
          }}
        >
          <Avatar
            initials={shortInitials(profile.id, profile.displayName)}
            tone="primary"
            size={84}
            imageUrl={profile.avatarUrl}
          />
          <View style={{ alignItems: "center", gap: spacing.xs }}>
            <Text style={[typography.screenTitle, { color: colors.textPrimary }]}>
              {profile.displayName}
            </Text>
            <Text style={[typography.label, { color: colors.primaryText }]}>
              @{profile.username}
            </Text>
            {session?.user.email ? (
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {session.user.email}
              </Text>
            ) : null}
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {profile.timezone}
            </Text>
          </View>
        </Card>

        <View style={{ flexDirection: "row", gap: spacing.md }}>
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

        <Card style={{ gap: spacing.xs }}>
          <SectionHeader title={isAr ? "التفضيلات" : "Preferences"} />
          <PreferenceControls />
        </Card>

        <ReminderCard />

        <View>
          <SectionHeader title={isAr ? "الحساب" : "Account"} />
          <Card padded={false}>
            {settings.map((setting, idx) => (
              <ListItem
                key={setting.labelEn}
                divider={idx > 0}
                leadingIcon={setting.icon}
                title={isAr ? setting.labelAr : setting.labelEn}
                showChevron
                onPress={setting.onPress}
              />
            ))}
          </Card>
        </View>

        <View style={{ gap: spacing.md }}>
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
            style={({ pressed }) => ({
              minHeight: 44,
              alignItems: "center",
              justifyContent: "center",
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <Text style={[typography.label, { color: colors.error }]}>
              {isAr ? "حذف الحساب نهائيًا" : "Delete account permanently"}
            </Text>
          </Pressable>
        </View>
      </View>

      <ConfirmDialog
        visible={showDeleteModal}
        title={isAr ? "حذف الحساب" : "Delete account"}
        description={
          isAr
            ? `سيؤدي هذا إلى حذف حسابك وصداقاتك وسجل إتماماتك نهائيًا دون إمكانية التراجع. لتأكيد ذلك اكتب «${requiredConfirm}».`
            : `This permanently deletes your account, friendships, and completion history and cannot be undone. Type "${requiredConfirm}" to confirm.`
        }
        confirmLabel={
          deleting
            ? isAr
              ? "جارٍ الحذف…"
              : "Deleting…"
            : isAr
              ? "حذف الحساب"
              : "Delete"
        }
        destructive
        loading={deleting}
        confirmDisabled={!canConfirmDelete}
        onCancel={() => setShowDeleteModal(false)}
        onConfirm={() => void handleDeleteAccount()}
      >
        <TextInputField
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
        {deleteError ? <FeedbackBanner message={deleteError} tone="error" /> : null}
      </ConfirmDialog>
    </Screen>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  const colors = useColors();
  return (
    <Card
      style={{
        flex: 1,
        alignItems: "center",
        gap: spacing.xs,
        paddingVertical: spacing.lg,
        paddingHorizontal: spacing.sm,
      }}
    >
      <Text style={[typography.screenTitle, { color: colors.primaryText }]}>
        {value}
      </Text>
      <Text
        style={[
          typography.badge,
          { color: colors.textSecondary, textAlign: "center" },
        ]}
      >
        {label}
      </Text>
    </Card>
  );
}
