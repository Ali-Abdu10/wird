import { describe, expect, it } from "vitest";

import { calculateStreak } from "../features/streaks/engine";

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
});
