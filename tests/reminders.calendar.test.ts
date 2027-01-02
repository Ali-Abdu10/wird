import { describe, expect, it } from "vitest";

import { buildDailyCalendarFile, parseReminderTime } from "../features/reminders/calendar";
import { REMINDER_SLOTS, SLOT_CONFIG } from "../features/reminders/slots";

describe("daily reminder", () => {
  it("parses 24-hour times with Latin or Arabic digits", () => {
    expect(parseReminderTime("5:30")).toEqual({ hour: 5, minute: 30 });
    expect(parseReminderTime("٢١:٠٥")).toEqual({ hour: 21, minute: 5 });
    expect(parseReminderTime("24:00")).toBeNull();
    expect(parseReminderTime("7")).toBeNull();
  });

  it("keeps morning and evening reminders independent", () => {
    for (const field of ["storageKey", "notificationId", "calendarUid"] as const) {
      expect(new Set(REMINDER_SLOTS.map((slot) => SLOT_CONFIG[slot][field])).size).toBe(2);
    }
    expect(SLOT_CONFIG.morning.notificationId).toBe("wird-daily-reminder");
  });

  it("builds a daily event at local time", () => {
    const file = buildDailyCalendarFile({ hour: 5, minute: 30 }, "وردك", "test@wird", new Date(2027, 0, 2, 12, 0));
    expect(file).toContain("DTSTART:20270102T053000\r\n");
    expect(file).toContain("RRULE:FREQ=DAILY\r\n");
  });
});
