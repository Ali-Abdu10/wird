import { describe, expect, it } from "vitest";

import { deviceTimezoneFor } from "../features/auth/timezone";

const fresh = { timezone: "UTC", createdAt: "2027-01-01T10:00:00Z", updatedAt: "2027-01-01T10:00:00Z" };

describe("deviceTimezoneFor", () => {
  it("uses the device timezone for a new Google profile", () => {
    expect(deviceTimezoneFor("google", fresh, "Africa/Addis_Ababa")).toBe("Africa/Addis_Ababa");
  });

  it("leaves email accounts, edited profiles and chosen timezones alone", () => {
    expect(deviceTimezoneFor("email", fresh, "Asia/Riyadh")).toBeNull();
    expect(deviceTimezoneFor("google", { ...fresh, updatedAt: "2027-01-02T10:00:00Z" }, "Asia/Riyadh")).toBeNull();
    expect(deviceTimezoneFor("google", { ...fresh, timezone: "Asia/Riyadh" }, "Europe/London")).toBeNull();
    expect(deviceTimezoneFor("google", fresh, "UTC")).toBeNull();
  });
});
