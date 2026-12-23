/**
 * Pure date-based streak calculation utilities (Phase 6).
 * Server RPC computes authoritative `wird_date` values in the group's timezone;
 * these helpers compute current & longest streaks deterministically from YYYY-MM-DD strings.
 */

function parseIsoDateUtc(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

function diffDays(a: string, b: string): number {
  return Math.round((parseIsoDateUtc(a) - parseIsoDateUtc(b)) / 86_400_000);
}

export function calculateStreak(
  completedDates: string[],
  serverToday: string,
): { currentStreak: number; longestStreak: number; lastCompletedDate: string | null } {
  if (completedDates.length === 0) {
    return { currentStreak: 0, longestStreak: 0, lastCompletedDate: null };
  }

  // Deduplicate and sort descending (YYYY-MM-DD)
  const uniqueDesc = Array.from(new Set(completedDates)).sort((a, b) => (a > b ? -1 : a < b ? 1 : 0));
  const lastCompletedDate = uniqueDesc[0];

  // Calculate longest streak across sorted unique dates
  let longestStreak = 1;
  let run = 1;
  for (let i = 1; i < uniqueDesc.length; i += 1) {
    if (diffDays(uniqueDesc[i - 1], uniqueDesc[i]) === 1) {
      run += 1;
      if (run > longestStreak) longestStreak = run;
    } else {
      run = 1;
    }
  }

  // Current streak is active only if last completion is today or yesterday (server date)
  const gapFromToday = diffDays(serverToday, lastCompletedDate);
  if (gapFromToday > 1) {
    return { currentStreak: 0, longestStreak, lastCompletedDate };
  }

  let currentStreak = 1;
  for (let i = 1; i < uniqueDesc.length; i += 1) {
    if (diffDays(uniqueDesc[i - 1], uniqueDesc[i]) === 1) {
      currentStreak += 1;
    } else {
      break;
    }
  }

  return { currentStreak, longestStreak, lastCompletedDate };
}
