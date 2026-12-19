export type Language = "en" | "ar";
export type ThemePreference = "light" | "dark" | "system";

export type UserProfile = {
  id: string;
  username: string;
  displayName: string;
  timezone: string;
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
};
