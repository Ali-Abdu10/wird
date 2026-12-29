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

// Phase 4 — Friends & Groups
export type FriendshipStatus = "pending" | "accepted" | "rejected" | "blocked";
export type GroupRole = "owner" | "member";

export type PublicUserSummary = {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
};

export type Friendship = {
  id: string;
  requesterId: string;
  addresseeId: string;
  status: FriendshipStatus;
  peer: PublicUserSummary | null;
  createdAt: string;
  updatedAt: string;
};

export type Group = {
  id: string;
  name: string;
  description: string | null;
  creatorId: string;
  timezone: string;
  isPrivate: boolean;
  createdAt: string;
  updatedAt: string;
};

export type GroupMember = {
  groupId: string;
  userId: string;
  role: GroupRole;
  joinedAt: string;
  profile: PublicUserSummary | null;
};

export type GroupInvitationStatus = "pending" | "accepted" | "declined" | "cancelled";

export type GroupInvitation = {
  id: string;
  groupId: string;
  groupName: string;
  groupDescription: string | null;
  groupTimezone: string;
  inviter: PublicUserSummary;
  invitee: PublicUserSummary;
  status: GroupInvitationStatus;
  createdAt: string;
  updatedAt: string;
  respondedAt: string | null;
};

// Phase 5 — Quran Reader & Shared Wird
export type WirdUnitType = "pages" | "juz" | "ayahs" | "surah";

export type GroupWirdPlan = {
  id: string;
  groupId: string;
  unitType: WirdUnitType;
  targetAmount: number;
  startReference: string | null;
  effectiveDate: string; // YYYY-MM-DD in group timezone
  createdBy: string;
  createdAt: string;
};

export type ReadingBookmark = {
  id: string;
  userId: string;
  pageNumber: number;
  surahName: string;
  juzNumber: number;
  updatedAt: string;
};

// Phase 6 — Streak Engine
export type WirdCompletion = {
  id: string;
  groupId: string;
  userId: string;
  wirdDate: string; // YYYY-MM-DD in group timezone (server-computed)
  completedAt: string;
};

export type GroupStreakState = {
  groupId: string;
  currentStreak: number;
  longestStreak: number;
  lastCompletedDate: string | null;
  updatedAt: string;
};

export type PersonalStreakState = {
  userId: string;
  currentStreak: number;
  longestStreak: number;
  lastCompletedDate: string | null;
  updatedAt: string;
};

// Phase 7 — Notifications & Activity
export type NotificationKind =
  | "friend_request"
  | "friend_accepted"
  | "group_invite"
  | "wird_reminder"
  | "wird_completed"
  | "streak_milestone";

export type AppNotification = {
  id: string;
  userId: string;
  kind: NotificationKind;
  title: string;
  body: string;
  groupId: string | null;
  isRead: boolean;
  createdAt: string;
};

export type ActivityItem = {
  id: string;
  userId: string;
  groupId: string | null;
  action: string;
  summary: string;
  createdAt: string;
};
