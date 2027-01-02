export type ReminderTime = { hour: number; minute: number };

/** Accepts "HH:MM" on a 24-hour clock, with Arabic-Indic or Latin digits. */
export function parseReminderTime(value: string): ReminderTime | null {
  const latin = value.replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));
  const match = /^\s*(\d{1,2}):(\d{2})\s*$/.exec(latin);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  return hour < 24 && minute < 60 ? { hour, minute } : null;
}

export function formatReminderTime({ hour, minute }: ReminderTime): string {
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

/** Local wall-clock time without a zone, so the event follows the device's timezone. */
function floatingStamp(date: Date, { hour, minute }: ReminderTime): string {
  const day = [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("");
  return `${day}T${formatReminderTime({ hour, minute }).replace(":", "")}00`;
}

const escapeText = (text: string) =>
  text.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\n/g, "\\n");

export function buildDailyCalendarFile(time: ReminderTime, title: string, now = new Date()): string {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//WIRD//Daily reminder//AR",
    "BEGIN:VEVENT",
    // A stable UID lets a calendar update the event when it is imported again.
    "UID:daily-wird-reminder@wird",
    `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d{3}/g, "")}`,
    `DTSTART:${floatingStamp(now, time)}`,
    "DURATION:PT15M",
    "RRULE:FREQ=DAILY",
    `SUMMARY:${escapeText(title)}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeText(title)}`,
    "TRIGGER:PT0M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

export function buildGoogleCalendarUrl(
  time: ReminderTime,
  title: string,
  timezone: string,
  now = new Date(),
): string {
  const start = floatingStamp(now, time);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${start}/${start}`,
    recur: "RRULE:FREQ=DAILY",
    ctz: timezone,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
