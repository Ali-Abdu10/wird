import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import type { SupportedLanguage } from "@/config/localization";
import { translate } from "@/config/localization";
import { deletePushToken, upsertPushToken } from "@/services/supabase/notifications";
import type { NotificationPreferences } from "@/types/domain";

const REMINDER_PREFS_KEY = "wird:reminder:prefs";
const REMINDER_NOTIFICATION_ID_KEY = "wird:reminder:notification-id";
const PUSH_TOKEN_KEY = "wird:reminder:push-token";
const ANDROID_CHANNEL_ID = "wird-daily-reminder";

export const DEFAULT_REMINDER_PREFS: NotificationPreferences = {
  reminderEnabled: false,
  reminderHour: 8,
  reminderMinute: 0,
  quietEncouragement: true,
};

let handlerConfigured = false;

export function configureForegroundNotificationHandler() {
  if (handlerConfigured || Platform.OS === "web") return;
  handlerConfigured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export async function loadLocalReminderPrefs(): Promise<NotificationPreferences> {
  try {
    const raw = await AsyncStorage.getItem(REMINDER_PREFS_KEY);
    if (!raw) return DEFAULT_REMINDER_PREFS;
    const parsed = JSON.parse(raw) as Partial<NotificationPreferences>;
    return {
      reminderEnabled: Boolean(parsed.reminderEnabled),
      reminderHour:
        typeof parsed.reminderHour === "number" && parsed.reminderHour >= 0 && parsed.reminderHour <= 23
          ? Math.trunc(parsed.reminderHour)
          : 8,
      reminderMinute:
        typeof parsed.reminderMinute === "number" && parsed.reminderMinute >= 0 && parsed.reminderMinute <= 59
          ? Math.trunc(parsed.reminderMinute)
          : 0,
      quietEncouragement: parsed.quietEncouragement !== false,
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : undefined,
    };
  } catch {
    return DEFAULT_REMINDER_PREFS;
  }
}

export async function saveLocalReminderPrefs(prefs: NotificationPreferences): Promise<void> {
  try {
    await AsyncStorage.setItem(REMINDER_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage failure silently on restricted environments.
  }
}

export async function getNotificationPermissionStatus(): Promise<
  "granted" | "denied" | "undetermined" | "unsupported"
> {
  if (Platform.OS === "web") return "unsupported";
  try {
    const res = await Notifications.getPermissionsAsync();
    return res.status;
  } catch {
    return "unsupported";
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  try {
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
        name: "Daily Wird Reminder",
        importance: Notifications.AndroidImportance.DEFAULT,
        sound: null,
        vibrationPattern: [0, 120],
        lightColor: "#0C4C44",
      });
    }
    const existing = await Notifications.getPermissionsAsync();
    if (existing.status === "granted") return true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.status === "granted";
  } catch {
    return false;
  }
}

export async function cancelDailyWirdReminder(): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    const storedId = await AsyncStorage.getItem(REMINDER_NOTIFICATION_ID_KEY);
    if (storedId) {
      await Notifications.cancelScheduledNotificationAsync(storedId);
      await AsyncStorage.removeItem(REMINDER_NOTIFICATION_ID_KEY);
    }
  } catch {
    // Best-effort cancellation.
  }
}

export async function scheduleDailyWirdReminder(
  hour: number,
  minute: number,
  language: SupportedLanguage,
): Promise<{ scheduled: boolean; permissionDenied?: boolean }> {
  if (Platform.OS === "web") return { scheduled: false };
  const granted = await requestNotificationPermission();
  if (!granted) return { scheduled: false, permissionDenied: true };

  await cancelDailyWirdReminder();

  const safeHour = Math.min(23, Math.max(0, Math.trunc(hour)));
  const safeMinute = Math.min(59, Math.max(0, Math.trunc(minute)));

  const identifier = await Notifications.scheduleNotificationAsync({
    content: {
      title: translate(language, "reminders.localTitle"),
      body: translate(language, "reminders.localBody"),
      sound: false,
      data: { route: "/quran" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: safeHour,
      minute: safeMinute,
      channelId: Platform.OS === "android" ? ANDROID_CHANNEL_ID : undefined,
    },
  });

  await AsyncStorage.setItem(REMINDER_NOTIFICATION_ID_KEY, identifier);
  return { scheduled: true };
}

export async function registerExpoPushTokenForUser(
  userId: string,
  timezone: string,
): Promise<{ registered: boolean; token?: string }> {
  if (Platform.OS === "web" || !userId) return { registered: false };
  const projectId =
    (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId ??
    Constants.easConfig?.projectId;
  if (!projectId) {
    // Gracefully skip remote push token registration when EAS projectId is not yet configured.
    return { registered: false };
  }
  const granted = await requestNotificationPermission();
  if (!granted) return { registered: false };

  try {
    const tokenRes = await Notifications.getExpoPushTokenAsync({ projectId });
    const token = tokenRes.data;
    if (!token) return { registered: false };
    const result = await upsertPushToken({
      userId,
      token,
      platform: Platform.OS === "ios" ? "ios" : "android",
      timezone,
    });
    if (result.error) return { registered: false };
    await AsyncStorage.setItem(PUSH_TOKEN_KEY, token);
    return { registered: true, token };
  } catch {
    return { registered: false };
  }
}

export async function unregisterStoredPushToken(): Promise<void> {
  try {
    const token = await AsyncStorage.getItem(PUSH_TOKEN_KEY);
    if (!token) return;
    await deletePushToken(token);
    await AsyncStorage.removeItem(PUSH_TOKEN_KEY);
  } catch {
    // Ignore cleanup errors.
  }
}
