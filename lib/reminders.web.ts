import AsyncStorage from "@react-native-async-storage/async-storage";
import { Linking } from "react-native";

import {
  buildDailyCalendarFile,
  buildGoogleCalendarUrl,
  formatReminderTime,
  parseReminderTime,
  type ReminderTime,
} from "@/features/reminders/calendar";
import { SLOT_CONFIG, type ReminderSlot } from "@/features/reminders/slots";

/**
 * A web page cannot schedule a notification while it is closed without a push
 * server, so the reminder is handed to the person's calendar instead.
 */
export const reminderMode: "notification" | "calendar" = "calendar";


/** Web reminders live in the calendar, so there is nothing to configure. */
export function configureReminderNotifications(): void {}

export async function getSavedReminder(slot: ReminderSlot): Promise<ReminderTime | null> {
  const value = await AsyncStorage.getItem(SLOT_CONFIG[slot].storageKey);
  return value ? parseReminderTime(value) : null;
}

export async function setReminder(slot: ReminderSlot, time: ReminderTime, title: string): Promise<{ error: "permission" | "failed" | null }> {
  try {
    const blob = new Blob([buildDailyCalendarFile(time, title, SLOT_CONFIG[slot].calendarUid)], { type: "text/calendar;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `wird-reminder-${slot}.ics`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    await AsyncStorage.setItem(SLOT_CONFIG[slot].storageKey, formatReminderTime(time));
    return { error: null };
  } catch {
    return { error: "failed" };
  }
}

/** The calendar event belongs to the person's calendar and is removed there. */
export async function clearReminder(slot: ReminderSlot): Promise<void> {
  await AsyncStorage.removeItem(SLOT_CONFIG[slot].storageKey);
}

export async function openGoogleCalendar(time: ReminderTime, title: string): Promise<void> {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  await Linking.openURL(buildGoogleCalendarUrl(time, title, timezone));
}
