import { describe, expect, it } from "vitest";

import { getRegistrationErrors, validateEmail, validatePassword, validateUsername } from "../features/auth/validation";

describe("auth validation", () => {
  it("accepts valid email and username values", () => {
    expect(validateEmail("sadiya@example.com")).toBe(true);
    expect(validateUsername("sadiya_12")).toBe(true);
  });

  it("rejects invalid usernames and weak passwords", () => {
    expect(validateUsername("1bad")).toBe(false);
    expect(validateUsername("ab")).toBe(false);
    expect(validatePassword("short")).toBe(false);
  });

  it("returns actionable registration errors", () => {
    const errors = getRegistrationErrors({ email: "bad", password: "123", confirmation: "456", displayName: "", username: "!" });
    expect(errors.email).toBeTruthy();
    expect(errors.password).toBeTruthy();
    expect(errors.confirmation).toBeTruthy();
    expect(errors.username).toBeTruthy();
    expect(errors.displayName).toBeTruthy();
  });
});
