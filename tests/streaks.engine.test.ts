import { describe, expect, it } from "vitest";

import { calculateStreak } from "../features/streaks/engine";

function formatDateInTimezone(isoInstant: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(isoInstant));
}

describe("streak engine", () => {
  it("returns zero streaks when no completions exist", () => {
    expect(calculateStreak([], "2026-12-23")).toEqual({
      currentStreak: 0,
      longestStreak: 0,
      lastCompletedDate: null,
    });
  });

  it("counts consecutive days ending today", () => {
    expect(
      calculateStreak(["2026-12-21", "2026-12-22", "2026-12-23"], "2026-12-23"),
    ).toEqual({
      currentStreak: 3,
      longestStreak: 3,
      lastCompletedDate: "2026-12-23",
    });
  });

  it("keeps current streak active when last completion was yesterday", () => {
    expect(
      calculateStreak(["2026-12-20", "2026-12-21", "2026-12-22"], "2026-12-23"),
    ).toEqual({
      currentStreak: 3,
      longestStreak: 3,
      lastCompletedDate: "2026-12-22",
    });
  });

  it("resets current streak after a missed day while preserving longest streak", () => {
    expect(
      calculateStreak(
        ["2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13", "2026-12-21"],
        "2026-12-23",
      ),
    ).toEqual({
      currentStreak: 0,
      longestStreak: 4,
      lastCompletedDate: "2026-12-21",
    });
  });

  it("deduplicates repeated completion dates safely", () => {
    expect(
      calculateStreak(["2026-12-22", "2026-12-22", "2026-12-23", "2026-12-23"], "2026-12-23"),
    ).toEqual({
      currentStreak: 2,
      longestStreak: 2,
      lastCompletedDate: "2026-12-23",
    });
  });

  it("handles unsorted dates cleanly", () => {
    expect(
      calculateStreak(["2026-12-23", "2026-12-20", "2026-12-22", "2026-12-21"], "2026-12-23"),
    ).toEqual({
      currentStreak: 4,
      longestStreak: 4,
      lastCompletedDate: "2026-12-23",
    });
  });

  it("counts accurately across US spring-forward DST (23-hour day)", () => {
    // America/New_York springs forward on 2026-03-08.
    const dates = [
      formatDateInTimezone("2026-03-07T18:00:00Z", "America/New_York"),
      formatDateInTimezone("2026-03-08T18:00:00Z", "America/New_York"),
      formatDateInTimezone("2026-03-09T18:00:00Z", "America/New_York"),
    ];
    expect(dates).toEqual(["2026-03-07", "2026-03-08", "2026-03-09"]);
    expect(calculateStreak(dates, "2026-03-09")).toEqual({
      currentStreak: 3,
      longestStreak: 3,
      lastCompletedDate: "2026-03-09",
    });
  });

  it("counts accurately across US fall-back DST (25-hour day)", () => {
    // America/New_York falls back on 2026-11-01.
    const dates = [
      formatDateInTimezone("2026-10-31T23:30:00Z", "America/New_York"),
      formatDateInTimezone("2026-11-01T23:30:00Z", "America/New_York"),
      formatDateInTimezone("2026-11-02T23:30:00Z", "America/New_York"),
    ];
    expect(dates).toEqual(["2026-10-31", "2026-11-01", "2026-11-02"]);
    expect(calculateStreak(dates, "2026-11-02")).toEqual({
      currentStreak: 3,
      longestStreak: 3,
      lastCompletedDate: "2026-11-02",
    });
  });

  it("counts accurately across Europe/London DST transitions", () => {
    const springDates = [
      formatDateInTimezone("2026-03-28T23:00:00Z", "Europe/London"),
      formatDateInTimezone("2026-03-29T22:30:00Z", "Europe/London"),
      formatDateInTimezone("2026-03-30T12:00:00Z", "Europe/London"),
    ];
    expect(springDates).toEqual(["2026-03-28", "2026-03-29", "2026-03-30"]);
    expect(calculateStreak(springDates, "2026-03-30").currentStreak).toBe(3);

    const autumnDates = [
      formatDateInTimezone("2026-10-24T22:00:00Z", "Europe/London"),
      formatDateInTimezone("2026-10-25T23:30:00Z", "Europe/London"),
      formatDateInTimezone("2026-10-26T12:00:00Z", "Europe/London"),
    ];
    expect(autumnDates).toEqual(["2026-10-24", "2026-10-25", "2026-10-26"]);
    expect(calculateStreak(autumnDates, "2026-10-26").currentStreak).toBe(3);
  });

  it("respects group midnight differences between Riyadh, UTC, and New York", () => {
    // 2026-12-30T22:00:00Z is already 2026-12-31 in Asia/Riyadh (UTC+3), still 2026-12-30 in UTC & NY.
    const instant = "2026-12-30T22:00:00Z";
    const riyadhToday = formatDateInTimezone(instant, "Asia/Riyadh");
    const utcToday = formatDateInTimezone(instant, "UTC");
    const nyToday = formatDateInTimezone(instant, "America/New_York");

    expect(riyadhToday).toBe("2026-12-31");
    expect(utcToday).toBe("2026-12-30");
    expect(nyToday).toBe("2026-12-30");

    const completions = ["2026-12-28", "2026-12-29"];
    expect(calculateStreak(completions, riyadhToday).currentStreak).toBe(0);
    expect(calculateStreak(completions, utcToday).currentStreak).toBe(2);
    expect(calculateStreak(completions, nyToday).currentStreak).toBe(2);
  });

  it("handles leap-year and non-leap-year February transitions and year rollover", () => {
    expect(
      calculateStreak(["2024-02-28", "2024-02-29", "2024-03-01"], "2024-03-01").currentStreak,
    ).toBe(3);
    expect(calculateStreak(["2026-02-28", "2026-03-01"], "2026-03-01").currentStreak).toBe(2);
    expect(calculateStreak(["2026-12-31", "2027-01-01"], "2027-01-01").currentStreak).toBe(2);
  });
});
