import type { ReminderTime } from "./calendar";

export type ReminderSlot = "morning" | "evening";

export const REMINDER_SLOTS: readonly ReminderSlot[] = ["morning", "evening"];

type SlotConfig = {
  storageKey: string;
  notificationId: string;
  calendarUid: string;
  defaultTime: ReminderTime;
  label: { ar: string; en: string };
  title: { ar: string; en: string };
};

/** The morning slot keeps the ids of the former single reminder, so existing reminders carry over. */
export const SLOT_CONFIG: Record<ReminderSlot, SlotConfig> = {
  morning: {
    storageKey: "wird.dailyReminder",
    notificationId: "wird-daily-reminder",
    calendarUid: "daily-wird-reminder@wird",
    defaultTime: { hour: 6, minute: 0 },
    label: { ar: "تذكير الصباح", en: "Morning reminder" },
    title: { ar: "حان وقت وِرد الصباح", en: "Time for your morning wird" },
  },
  evening: {
    storageKey: "wird.dailyReminder.evening",
    notificationId: "wird-daily-reminder-evening",
    calendarUid: "daily-wird-reminder-evening@wird",
    defaultTime: { hour: 17, minute: 0 },
    label: { ar: "تذكير المساء", en: "Evening reminder" },
    title: { ar: "حان وقت وِرد المساء", en: "Time for your evening wird" },
  },
};
