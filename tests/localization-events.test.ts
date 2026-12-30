import { describe, expect, it } from "vitest";

import { messages, translate } from "../config/localization";
import { getRegistrationErrors } from "../features/auth/validation";
import { formatActivitySummary, formatNotificationText } from "../lib/localized-events";

describe("localization and structured events", () => {
  it("keeps exact key parity between English and Arabic dictionaries", () => {
    const enKeys = Object.keys(messages.en).sort();
    const arKeys = Object.keys(messages.ar).sort();
    expect(arKeys).toEqual(enKeys);
  });

  it("interpolates placeholders and localizes auth validation errors", () => {
    expect(translate("en", "quran.pageLabel", { page: 562 })).toBe("Page 562");
    expect(translate("ar", "quran.pageLabel", { page: 562 })).toBe("صفحة 562");

    const arErrors = getRegistrationErrors(
      { email: "bad", password: "123", confirmation: "456", displayName: "", username: "!" },
      "ar",
    );
    expect(arErrors.email).toContain("بريد");
    expect(arErrors.password).toContain("8");
    expect(arErrors.confirmation).toContain("متطابقتين");
  });

  it("formats structured server notifications in both languages", () => {
    const invite = {
      kind: "group_invite" as const,
      title: "Group invitation",
      body: "fallback",
      data: { actor_name: "Ali", group_name: "Fajr Circle" },
    };
    expect(formatNotificationText(invite, "en").body).toBe(
      'Ali invited you to join "Fajr Circle".',
    );
    expect(formatNotificationText(invite, "ar").body).toContain("Fajr Circle");
    expect(formatNotificationText(invite, "ar").title).toBe("دعوة إلى مجموعة");

    const milestone = {
      kind: "streak_milestone" as const,
      title: "7-day streak!",
      body: "fallback",
      data: { days: 7, group_name: "Fajr Circle" },
    };
    expect(formatNotificationText(milestone, "ar").title).toBe("سلسلة 7 يوم!");
  });

  it("formats structured activity events in both languages", () => {
    expect(
      formatActivitySummary(
        {
          action: "wird_completed",
          summary: "Completed today's wird.",
          metadata: { group_name: "Fajr Circle" },
          groupName: "Fajr Circle",
        },
        "ar",
      ),
    ).toBe("أتمّ وِرد اليوم في «Fajr Circle».");

    expect(
      formatActivitySummary(
        {
          action: "streak_milestone",
          summary: "Reached a 30-day streak!",
          metadata: { days: 30, group_name: "Fajr Circle" },
          groupName: "Fajr Circle",
        },
        "en",
      ),
    ).toBe('Reached a 30-day streak in "Fajr Circle"!');
  });
});
