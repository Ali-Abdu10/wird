import type { GroupWirdPlan } from "@/types/domain";

/**
 * Generates Unicode-safe initials (1-2 characters) from a display name,
 * falling back to alphanumeric characters from an ID.
 */
export function shortInitials(fallbackId: string, displayName?: string | null): string {
  const parts = (displayName ?? "").trim().split(/\s+/).filter(Boolean);
  const initials =
    parts.length > 1
      ? parts
          .slice(0, 2)
          .map((part) => Array.from(part)[0] ?? "")
          .join("")
      : Array.from(parts[0] ?? "")
          .slice(0, 2)
          .join("");
  return (
    initials.toUpperCase() ||
    fallbackId.replace(/[^a-zA-Z0-9]/g, "").slice(0, 2).toUpperCase() ||
    "WI"
  );
}

/**
 * Formats a server-computed YYYY-MM-DD date string without drifting to the device's clock.
 */
export function formatServerDate(dateStr: string, language: "en" | "ar"): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return dateStr;
  const [, y, m, d] = match;
  const utcDate = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
  try {
    return new Intl.DateTimeFormat(language === "ar" ? "ar-EG" : "en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    }).format(utcDate);
  } catch {
    return dateStr;
  }
}

/**
 * Returns the short weekday letter for a server-computed YYYY-MM-DD string.
 */
export function weekdayLabel(dateStr: string, language: "en" | "ar"): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return "";
  const [, y, m, d] = match;
  const dayIndex = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d))).getUTCDay();
  const arLabels = ["ح", "ن", "ث", "ر", "خ", "ج", "س"];
  const enLabels = ["S", "M", "T", "W", "T", "F", "S"];
  return language === "ar" ? arLabels[dayIndex] : enLabels[dayIndex];
}

/**
 * Formats a shared wird plan target in Arabic or English.
 */
export function formatWirdPlanLabel(
  plan: Pick<GroupWirdPlan, "unitType" | "targetAmount">,
  isAr: boolean,
): string {
  const { unitType, targetAmount } = plan;
  if (isAr) {
    switch (unitType) {
      case "pages":
        return targetAmount === 1
          ? "صفحة واحدة"
          : targetAmount === 2
            ? "صفحتان"
            : targetAmount <= 10
              ? `${targetAmount} صفحات`
              : `${targetAmount} صفحة`;
      case "juz":
        return targetAmount === 1
          ? "جزء واحد"
          : targetAmount === 2
            ? "جزءان"
            : targetAmount <= 10
              ? `${targetAmount} أجزاء`
              : `${targetAmount} جزءًا`;
      case "surah":
        return targetAmount === 1
          ? "سورة واحدة"
          : targetAmount === 2
            ? "سورتان"
            : targetAmount <= 10
              ? `${targetAmount} سور`
              : `${targetAmount} سورة`;
      case "ayahs":
        return targetAmount === 1
          ? "آية واحدة"
          : targetAmount === 2
            ? "آيتان"
            : targetAmount <= 10
              ? `${targetAmount} آيات`
              : `${targetAmount} آية`;
    }
  }

  switch (unitType) {
    case "pages":
      return `${targetAmount} ${targetAmount === 1 ? "page" : "pages"}`;
    case "juz":
      return `${targetAmount} juz`;
    case "surah":
      return `${targetAmount} ${targetAmount === 1 ? "surah" : "surahs"}`;
    case "ayahs":
      return `${targetAmount} ${targetAmount === 1 ? "ayah" : "ayahs"}`;
  }
}

export const WIRD_UNIT_LIMITS: Record<GroupWirdPlan["unitType"], number> = {
  pages: 604,
  juz: 30,
  surah: 114,
  ayahs: 6236,
};

const FALLBACK_TIMEZONES = [
  "UTC",
  "Asia/Riyadh",
  "Asia/Makkah",
  "Asia/Dubai",
  "Asia/Kuwait",
  "Asia/Qatar",
  "Asia/Bahrain",
  "Asia/Muscat",
  "Asia/Baghdad",
  "Asia/Amman",
  "Asia/Beirut",
  "Asia/Damascus",
  "Asia/Jerusalem",
  "Asia/Gaza",
  "Asia/Aden",
  "Africa/Cairo",
  "Africa/Khartoum",
  "Africa/Addis_Ababa",
  "Africa/Nairobi",
  "Africa/Casablanca",
  "Africa/Algiers",
  "Africa/Tunis",
  "Africa/Tripoli",
  "Africa/Lagos",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "Europe/Madrid",
  "Europe/Rome",
  "Europe/Amsterdam",
  "Europe/Istanbul",
  "Europe/Moscow",
  "Asia/Karachi",
  "Asia/Kolkata",
  "Asia/Dhaka",
  "Asia/Jakarta",
  "Asia/Kuala_Lumpur",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Australia/Sydney",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Toronto",
  "America/Sao_Paulo",
];

/**
 * Returns a deduplicated sorted list of supported IANA timezones,
 * merging runtime Intl.supportedValuesOf("timeZone") when available.
 */
export function listTimezones(): string[] {
  const seen = new Set<string>(FALLBACK_TIMEZONES);
  try {
    const intl = Intl as typeof Intl & { supportedValuesOf?: (key: string) => string[] };
    const runtimeZones = intl.supportedValuesOf?.("timeZone");
    if (Array.isArray(runtimeZones)) {
      for (const tz of runtimeZones) {
        if (tz) seen.add(tz);
      }
    }
  } catch {
    // Fallback list is already populated.
  }
  return Array.from(seen).sort((a, b) => a.localeCompare(b));
}


/** Arabic and English Hijri month/era markers that Intl may append. */
const HIJRI_ERA_MARKER = /\s*(?:هـ|ه|AH)\s*$/i;

/** Removes a trailing era marker, so the screen can add its own once. */
export function stripHijriEraMarker(text: string): string {
  return text.replace(HIJRI_ERA_MARKER, "").trim();
}

/** Only what the helper reads, so tests and engines can supply smaller fakes. */
type DateFormatter = {
  format: (date: Date) => string;
  resolvedOptions: () => { calendar?: string };
};
type DateFormatterFactory = (locale: string, options: Intl.DateTimeFormatOptions) => DateFormatter;

const HIJRI_CALENDARS = ["islamic-umalqura", "islamic"] as const;

/**
 * The Hijri date as "day month year" without an era marker, or "" when no
 * Hijri calendar is available. An engine that ignores an unknown calendar
 * falls back to Gregorian silently, so the resolved calendar is checked before
 * using the output. Gregorian text must never be shown as Hijri.
 */
export function formatHijriDate(
  date: Date,
  language: "ar" | "en",
  createFormatter: DateFormatterFactory = (locale, options) => new Intl.DateTimeFormat(locale, options),
): string {
  for (const calendar of HIJRI_CALENDARS) {
    try {
      const formatter = createFormatter(language, {
        calendar,
        day: "numeric",
        month: "long",
        year: "numeric",
      });
      const resolved = formatter.resolvedOptions().calendar ?? "";
      if (!resolved.startsWith("islamic")) continue;
      return stripHijriEraMarker(formatter.format(date));
    } catch {
      // Try the next calendar name; an unsupported one throws.
    }
  }
  return "";
}
