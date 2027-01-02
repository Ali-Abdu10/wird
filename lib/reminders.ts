import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { formatReminderTime, parseReminderTime, type ReminderTime } from "@/features/reminders/calendar";

/** Native builds schedule a notification on the device. The web build uses reminders.web.ts. */
export const reminderMode: "notification" | "calendar" = "notification";

const STORAGE_KEY = "wird.dailyReminder";
const NOTIFICATION_ID = "wird-daily-reminder";
const CHANNEL_ID = "wird-reminders";

export async function getSavedReminder(): Promise<ReminderTime | null> {
  const value = await AsyncStorage.getItem(STORAGE_KEY);
  return value ? parseReminderTime(value) : null;
}

export async function setReminder(time: ReminderTime, title: string): Promise<{ error: "permission" | "failed" | null }> {
  try {
    if (Platform.OS === "android") {
      // Android 13 only shows the permission prompt once a channel exists.
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: "WIRD",
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }
    const permission = await Notifications.requestPermissionsAsync();
    if (!permission.granted) return { error: "permission" };

    await Notifications.cancelScheduledNotificationAsync(NOTIFICATION_ID);
    await Notifications.scheduleNotificationAsync({
      identifier: NOTIFICATION_ID,
      content: { title },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: time.hour,
        minute: time.minute,
        channelId: CHANNEL_ID,
      },
    });
    await AsyncStorage.setItem(STORAGE_KEY, formatReminderTime(time));
    return { error: null };
  } catch {
    return { error: "failed" };
  }
}

export async function clearReminder(): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(NOTIFICATION_ID);
  await AsyncStorage.removeItem(STORAGE_KEY);
}

export async function openGoogleCalendar(_time: ReminderTime, _title: string): Promise<void> {}
