import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { formatReminderTime, parseReminderTime, type ReminderTime } from "@/features/reminders/calendar";
import { SLOT_CONFIG, type ReminderSlot } from "@/features/reminders/slots";

/** Native builds schedule a notification on the device. The web build uses reminders.web.ts. */
export const reminderMode: "notification" | "calendar" = "notification";

const CHANNEL_ID = "wird-reminders";

/** Without a handler, a reminder that fires while the app is open is not shown. */
export function configureReminderNotifications(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export async function getSavedReminder(slot: ReminderSlot): Promise<ReminderTime | null> {
  const value = await AsyncStorage.getItem(SLOT_CONFIG[slot].storageKey);
  return value ? parseReminderTime(value) : null;
}

export async function setReminder(slot: ReminderSlot, time: ReminderTime, title: string): Promise<{ error: "permission" | "failed" | null }> {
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

    await Notifications.cancelScheduledNotificationAsync(SLOT_CONFIG[slot].notificationId);
    await Notifications.scheduleNotificationAsync({
      identifier: SLOT_CONFIG[slot].notificationId,
      content: { title },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: time.hour,
        minute: time.minute,
        channelId: CHANNEL_ID,
      },
    });
    await AsyncStorage.setItem(SLOT_CONFIG[slot].storageKey, formatReminderTime(time));
    return { error: null };
  } catch {
    return { error: "failed" };
  }
}

export async function clearReminder(slot: ReminderSlot): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(SLOT_CONFIG[slot].notificationId);
  await AsyncStorage.removeItem(SLOT_CONFIG[slot].storageKey);
}

export async function openGoogleCalendar(_time: ReminderTime, _title: string): Promise<void> {}
