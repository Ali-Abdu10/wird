import { describe, expect, it } from "vitest";

import { safeError } from "../services/supabase/errors";

describe("safeError", () => {
  it("hides raw Postgres constraint and schema errors behind the fallback", () => {
    const rawPgError = {
      code: "23505",
      message: 'duplicate key value violates unique constraint "group_invitations_pending_unique_idx"',
    };
    expect(safeError(rawPgError, "Could not send invitation.")).toBe("Could not send invitation.");
    expect(
      safeError(new Error('relation "public.secret_table" does not exist'), "Request failed."),
    ).toBe("Request failed.");
  });

  it("maps known auth, network, friendship, group, and wird RPC messages", () => {
    expect(safeError(new Error("Invalid login credentials"))).toBe(
      "The email or password is incorrect.",
    );
    expect(safeError({ message: "duplicate key value violates unique constraint profiles_username_lower_idx" })).toBe(
      "That username is already taken.",
    );
    expect(safeError({ message: "please wait before sending another friend request" })).toBe(
      "Please wait before sending another friend request.",
    );
    expect(safeError({ message: "only accepted friends can be invited" })).toBe(
      "Only accepted friends can be invited to a group.",
    );
    expect(safeError({ message: "effective_date cannot be in the past" })).toBe(
      "A wird plan cannot start on a past date.",
    );
    expect(safeError({ message: "no active wird plan for today" })).toBe(
      "This group does not have an active wird plan for today yet.",
    );
    expect(safeError({ message: "wird already completed for today" })).toBe(
      "Your wird is already recorded for today.",
    );
    expect(safeError(new Error("Failed to fetch"))).toBe(
      "We could not reach the server. Check your connection and try again.",
    );
  });

  it("returns fallback when error shape has no message", () => {
    expect(safeError(null, "Fallback message")).toBe("Fallback message");
    expect(safeError({ code: "PGRST116" }, "Fallback message")).toBe("Fallback message");
  });
});
