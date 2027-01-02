export type ServiceResult<T> = { data: T; error: null } | { data: null; error: string };

export const SUPABASE_UNAVAILABLE_MESSAGE =
  "Supabase is not configured. Add the authorized development environment first.";

export function unavailable<T>(): ServiceResult<T> {
  return { data: null, error: SUPABASE_UNAVAILABLE_MESSAGE };
}

function extractMessage(error: unknown): string {
  if (error instanceof Error && typeof error.message === "string") {
    return error.message;
  }
  if (typeof error === "object" && error !== null && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string") return message;
  }
  return "";
}

const KNOWN_ERROR_RULES: ReadonlyArray<readonly [RegExp, string]> = [
  // Auth
  [/invalid login credentials/i, "The email or password is incorrect."],
  [/email not confirmed/i, "Please verify your email before logging in."],
  [/user already registered/i, "This email is already registered. Try logging in instead."],
  [/rate limit|too many requests/i, "Too many attempts. Please wait a moment and try again."],
  // Network
  [
    /network|failed to fetch|fetch failed|connection refused|timeout/i,
    "We could not reach the server. Check your connection and try again.",
  ],
  // Generic RPC / Auth guards
  [/authentication required/i, "Please sign in to continue."],
  // Friendships
  [/cannot send a friend request to yourself/i, "You cannot send a friend request to yourself."],
  [/user not found/i, "That user could not be found."],
  [/already friends/i, "You are already friends."],
  [/friend request unavailable/i, "This friend request is unavailable."],
  [/friend request already sent/i, "Friend request already sent."],
  [/friend request was declined/i, "This friend request was previously declined."],
  [
    /please wait before sending another friend request/i,
    "Please wait before sending another friend request.",
  ],
  [
    /friend request not found or no longer pending/i,
    "This friend request is no longer pending.",
  ],
  [
    /outgoing request not found or no longer pending/i,
    "This request is no longer pending.",
  ],
  [/friendship not found/i, "Friendship not found."],
  [/blocked user not found/i, "This user is not blocked."],
  [/action unavailable/i, "This action is currently unavailable."],
  // Groups & Invitations
  [/group not found/i, "Group not found."],
  [/not a member of this group/i, "You are not a member of this group."],
  [/only the group owner/i, "Only the group owner can perform this action."],
  [
    /transfer ownership or remove members before leaving/i,
    "Please remove other members before leaving as the group owner.",
  ],
  [/use leave_group to leave/i, "Use the leave group option instead."],
  [/cannot invite yourself/i, "You cannot invite yourself."],
  [/only accepted friends can be invited/i, "Only accepted friends can be invited to a group."],
  [/already a member of this group/i, "This user is already a member of the group."],
  [/invitation already pending/i, "An invitation is already pending for this friend."],
  [
    /invitation not found or no longer pending/i,
    "This invitation is no longer pending.",
  ],
  [/invitation unavailable/i, "This invitation is no longer available."],
  [/invalid response/i, "Invalid response."],
  // Group validation & Wird plans
  [/invalid group name/i, "Group name must be between 2 and 80 characters."],
  [/invalid group description/i, "Group description must be 300 characters or fewer."],
  [/invalid timezone/i, "Please choose a valid timezone."],
  [/invalid unit type/i, "Please choose a valid wird unit."],
  [/invalid target amount/i, "Please enter a valid target amount for the selected unit."],
  [/invalid start reference/i, "Start reference must be 80 characters or fewer."],
  [/effective_date cannot be in the past/i, "A wird plan cannot start on a past date."],
  [/no active wird plan for today/i, "This group does not have an active wird plan for today yet."],
  [/wird already completed for today/i, "Your wird is already recorded for today."],
  [/no completion to undo for today/i, "There is no completion to undo for today."],
  [/invalid avatar url/i, "The profile photo URL must be a valid HTTPS address."],
  [/profile not found/i, "Your profile could not be found."],
];

/**
 * Converts Supabase/Postgres/RPC errors into safe user-facing messages
 * without exposing raw SQL errors, constraint names, or internal schema details.
 */
export function safeError(
  error: unknown,
  fallback = "We could not complete that request. Please check your details and try again.",
): string {
  const message = extractMessage(error);
  if (!message) return fallback;

  if (/username/i.test(message) && /duplicate|unique|already/i.test(message)) {
    return "That username is already taken.";
  }

  for (const [pattern, friendly] of KNOWN_ERROR_RULES) {
    if (pattern.test(message)) {
      return friendly;
    }
  }

  return fallback;
}
