import type { UserProfile } from "@/types/domain";

function readDeviceTimezone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}

/**
 * Google sign-ups reach the database without a timezone and default to UTC.
 * Returns the device timezone to save for a Google profile that has never been
 * edited, otherwise null. An edited profile is left alone, even if it says UTC.
 */
export function deviceTimezoneFor(
  provider: string | undefined,
  profile: Pick<UserProfile, "timezone" | "createdAt" | "updatedAt">,
  deviceTimezone: string | undefined = readDeviceTimezone(),
): string | null {
  if (provider !== "google") return null;
  if (profile.timezone !== "UTC" || profile.updatedAt !== profile.createdAt) return null;
  if (!deviceTimezone || deviceTimezone === "UTC") return null;
  return deviceTimezone;
}
