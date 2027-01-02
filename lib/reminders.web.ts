import AsyncStorage from "@react-native-async-storage/async-storage";
import { Linking } from "react-native";

import {
  buildDailyCalendarFile,
  buildGoogleCalendarUrl,
  formatReminderTime,
  parseReminderTime,
  type ReminderTime,
} from "@/features/reminders/calendar";

/**
 * A web page cannot schedule a notification while it is closed without a push
 * server, so the reminder is handed to the person's calendar instead.
 */
export const reminderMode: "notification" | "calendar" = "calendar";

const STORAGE_KEY = "wird.dailyReminder";

export async function getSavedReminder(): Promise<ReminderTime | null> {
  const value = await AsyncStorage.getItem(STORAGE_KEY);
  return value ? parseReminderTime(value) : null;
}

export async function setReminder(time: ReminderTime, title: string): Promise<{ error: "permission" | "failed" | null }> {
  try {
    const blob = new Blob([buildDailyCalendarFile(time, title)], { type: "text/calendar;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "wird-reminder.ics";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    await AsyncStorage.setItem(STORAGE_KEY, formatReminderTime(time));
    return { error: null };
  } catch {
    return { error: "failed" };
  }
}

/** The calendar event belongs to the person's calendar and is removed there. */
export async function clearReminder(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEY);
}

export async function openGoogleCalendar(time: ReminderTime, title: string): Promise<void> {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  await Linking.openURL(buildGoogleCalendarUrl(time, title, timezone));
}
