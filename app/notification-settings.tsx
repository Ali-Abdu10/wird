import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Platform, Pressable, Switch, Text, View } from "react-native";

import { AuthGuard } from "@/components/auth-guard";
import { AppScreen } from "@/components/ui/app-screen";
import {
  Card,
  IconButton,
  PrimaryButton,
  SecondaryButton,
} from "@/components/ui/wird-ui";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import { useLocalization } from "@/lib/localization-provider";
import {
  DEFAULT_REMINDER_PREFS,
  cancelDailyWirdReminder,
  getNotificationPermissionStatus,
  loadLocalReminderPrefs,
  registerExpoPushTokenForUser,
  requestNotificationPermission,
  saveLocalReminderPrefs,
  scheduleDailyWirdReminder,
} from "@/services/notifications/local-reminders";
import {
  getNotificationPreferences,
  upsertNotificationPreferences,
} from "@/services/supabase/notifications";
import type { NotificationPreferences } from "@/types/domain";

const TIME_PRESETS = [
  { key: "reminders.presetFajr" as const, hour: 6, minute: 0 },
  { key: "reminders.presetMidday" as const, hour: 12, minute: 30 },
  { key: "reminders.presetEvening" as const, hour: 18, minute: 0 },
  { key: "reminders.presetNight" as const, hour: 21, minute: 0 },
];

function formatTime(hour: number, minute: number): string {
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export default function NotificationSettingsScreen() {
  const { session, profile } = useAuth();
  const { language, isRTL, t } = useLocalization();
  const colors = useColors();
  const userId = session?.user?.id ?? "";
  const timezone = profile?.timezone ?? "UTC";

  const [prefs, setPrefs] = useState<NotificationPreferences>(DEFAULT_REMINDER_PREFS);
  const [permission, setPermission] = useState<
    "granted" | "denied" | "undetermined" | "unsupported"
  >("undetermined");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const hydrate = async () => {
      const [localPrefs, perm] = await Promise.all([
        loadLocalReminderPrefs(),
        getNotificationPermissionStatus(),
      ]);
      if (!active) return;
      setPrefs(localPrefs);
      setPermission(perm);

      if (userId) {
        const remote = await getNotificationPreferences(userId);
        if (!active || remote.error || !remote.data) return;
        setPrefs(remote.data);
        await saveLocalReminderPrefs(remote.data);
      }
    };
    void hydrate();
    return () => {
      active = false;
    };
  }, [userId]);

  const adjustHour = (delta: number) => {
    setPrefs((prev) => ({
      ...prev,
      reminderHour: (prev.reminderHour + delta + 24) % 24,
    }));
  };

  const adjustMinute = (delta: number) => {
    setPrefs((prev) => {
      const next = (prev.reminderMinute + delta + 60) % 60;
      return { ...prev, reminderMinute: next };
    });
  };

  const handleRequestPermission = async () => {
    const granted = await requestNotificationPermission();
    setPermission(granted ? "granted" : "denied");
    if (granted && userId) {
      await registerExpoPushTokenForUser(userId, timezone);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    setError(null);

    await saveLocalReminderPrefs(prefs);

    if (prefs.reminderEnabled) {
      const scheduled = await scheduleDailyWirdReminder(
        prefs.reminderHour,
        prefs.reminderMinute,
        language,
      );
      if (scheduled.permissionDenied) {
        setPermission("denied");
      } else if (scheduled.scheduled) {
        setPermission("granted");
        if (userId) {
          await registerExpoPushTokenForUser(userId, timezone);
        }
      }
    } else {
      await cancelDailyWirdReminder();
    }

    if (userId) {
      const remote = await upsertNotificationPreferences(userId, prefs);
      setSaving(false);
      if (remote.error) {
        setFeedback(t("reminders.localOnlySaved"));
        return;
      }
      setFeedback(t("reminders.saved"));
      return;
    }

    setSaving(false);
    setFeedback(t("reminders.localOnlySaved"));
  };

  const permissionMessage =
    Platform.OS === "web" || permission === "unsupported"
      ? t("reminders.permissionWeb")
      : permission === "granted"
        ? t("reminders.permissionGranted")
        : permission === "denied"
          ? t("reminders.permissionDenied")
          : t("reminders.permissionUndetermined");

  return (
    <AuthGuard>
      <AppScreen>
        <View className="gap-6">
          <View className="flex-row items-center gap-3">
            <IconButton
              icon={isRTL ? "arrow-forward" : "arrow-back"}
              accessibilityLabel={t("common.back")}
              onPress={() => router.back()}
            />
            <View className="flex-1 gap-0.5">
              <Text className="text-xs font-bold uppercase tracking-[2px] text-primary">
                {t("reminders.eyebrow")}
              </Text>
              <Text className="text-2xl font-bold text-foreground">
                {t("reminders.title")}
              </Text>
            </View>
          </View>

          <Card variant="elevated" className="gap-4 p-5">
            <View className="flex-row items-center justify-between gap-4">
              <View className="flex-1 gap-1">
                <Text className="text-base font-bold text-foreground">
                  {t("reminders.enableTitle")}
                </Text>
                <Text className="text-xs leading-5 text-muted">
                  {t("reminders.enableBody")}
                </Text>
              </View>
              <Switch
                value={prefs.reminderEnabled}
                onValueChange={(value) =>
                  setPrefs((prev) => ({ ...prev, reminderEnabled: value }))
                }
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={colors.background}
              />
            </View>

            <View
              style={{ borderTopWidth: 1, borderTopColor: colors.border }}
              className="gap-4 pt-4"
            >
              <Text className="text-sm font-bold text-foreground">
                {t("reminders.timeLabel")} ({timezone})
              </Text>
              <View className="flex-row items-center justify-center gap-4">
                <View className="items-center gap-2">
                  <IconButton
                    icon="chevron-up"
                    accessibilityLabel="+"
                    onPress={() => adjustHour(1)}
                  />
                  <Text className="text-3xl font-bold text-primary">
                    {String(prefs.reminderHour).padStart(2, "0")}
                  </Text>
                  <IconButton
                    icon="chevron-down"
                    accessibilityLabel="-"
                    onPress={() => adjustHour(-1)}
                  />
                </View>
                <Text className="text-3xl font-bold text-foreground">:</Text>
                <View className="items-center gap-2">
                  <IconButton
                    icon="chevron-up"
                    accessibilityLabel="+"
                    onPress={() => adjustMinute(15)}
                  />
                  <Text className="text-3xl font-bold text-primary">
                    {String(prefs.reminderMinute).padStart(2, "0")}
                  </Text>
                  <IconButton
                    icon="chevron-down"
                    accessibilityLabel="-"
                    onPress={() => adjustMinute(-15)}
                  />
                </View>
              </View>

              <View className="gap-2">
                <Text className="text-xs font-bold text-muted">
                  {t("reminders.presetsLabel")}
                </Text>
                <View className="flex-row flex-wrap gap-2">
                  {TIME_PRESETS.map((preset) => {
                    const active =
                      prefs.reminderHour === preset.hour &&
                      prefs.reminderMinute === preset.minute;
                    return (
                      <Pressable
                        key={preset.key}
                        accessibilityRole="button"
                        onPress={() =>
                          setPrefs((prev) => ({
                            ...prev,
                            reminderHour: preset.hour,
                            reminderMinute: preset.minute,
                          }))
                        }
                        style={{
                          backgroundColor: active ? colors.primary : colors.surfaceMuted,
                          borderColor: active ? colors.primary : colors.border,
                          borderWidth: 1,
                        }}
                        className="rounded-xl px-3.5 py-2"
                      >
                        <Text
                          style={{
                            color: active ? colors.background : colors.foreground,
                          }}
                          className="text-xs font-bold"
                        >
                          {t(preset.key)} · {formatTime(preset.hour, preset.minute)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>
          </Card>

          <Card className="flex-row items-center justify-between gap-4 p-5">
            <View className="flex-1 gap-1">
              <Text className="text-base font-bold text-foreground">
                {t("reminders.encouragementTitle")}
              </Text>
              <Text className="text-xs leading-5 text-muted">
                {t("reminders.encouragementBody")}
              </Text>
            </View>
            <Switch
              value={prefs.quietEncouragement}
              onValueChange={(value) =>
                setPrefs((prev) => ({ ...prev, quietEncouragement: value }))
              }
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.background}
            />
          </Card>

          <Card className="gap-3 p-4">
            <View className="flex-row items-start gap-2.5">
              <Ionicons name="notifications-outline" size={18} color={colors.primary} />
              <Text className="flex-1 text-xs leading-5 text-muted">{permissionMessage}</Text>
            </View>
            {Platform.OS !== "web" && permission !== "granted" && permission !== "unsupported" ? (
              <SecondaryButton
                title={t("reminders.enablePermission")}
                compact
                onPress={() => void handleRequestPermission()}
              />
            ) : null}
          </Card>

          {feedback ? (
            <View className="flex-row items-center gap-2 rounded-2xl bg-success/10 p-3.5">
              <Ionicons name="checkmark-circle" size={18} color={colors.success} />
              <Text className="flex-1 text-sm font-bold text-success">{feedback}</Text>
            </View>
          ) : null}

          {error ? (
            <Text className="rounded-2xl bg-error/10 p-3.5 text-sm text-error">{error}</Text>
          ) : null}

          <PrimaryButton
            title={saving ? t("common.saving") : t("reminders.saveButton")}
            loading={saving}
            onPress={() => void handleSave()}
          />
        </View>
      </AppScreen>
    </AuthGuard>
  );
}
