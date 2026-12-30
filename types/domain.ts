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
  surahNumber: number;
  ayahNumber: number;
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

// Phase 7 — Notifications, Activity & Reminders
export type NotificationKind =
  | "friend_request"
  | "friend_accepted"
  | "group_invite"
  | "wird_reminder"
  | "wird_completed"
  | "streak_milestone";

export type NotificationData = {
  actor_id?: string;
  actor_name?: string;
  group_name?: string;
  invitation_id?: string;
  days?: number;
  wird_date?: string;
};

export type AppNotification = {
  id: string;
  userId: string;
  kind: NotificationKind;
  title: string;
  body: string;
  groupId: string | null;
  data: NotificationData;
  isRead: boolean;
  createdAt: string;
};

export type ActivityMetadata = {
  group_name?: string;
  wird_date?: string;
  days?: number;
};

export type ActivityItem = {
  id: string;
  userId: string;
  username?: string;
  displayName?: string;
  avatarUrl?: string | null;
  groupId: string | null;
  groupName?: string | null;
  action: string;
  summary: string;
  metadata: ActivityMetadata;
  createdAt: string;
};

export type NotificationPreferences = {
  reminderEnabled: boolean;
  reminderHour: number;
  reminderMinute: number;
  quietEncouragement: boolean;
  updatedAt?: string;
};

export type GroupMemberSummary = {
  groupId: string;
  userId: string;
  role: GroupRole;
  joinedAt: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  completedToday: boolean;
  currentStreak: number;
  longestStreak: number;
  lastCompletedDate: string | null;
};

export type RecentGroupCompletion = {
  id: string;
  groupId: string;
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  wirdDate: string;
  completedAt: string;
};

export type GroupSummary = {
  serverToday: string;
  group: Group;
  activePlan: GroupWirdPlan | null;
  upcomingPlan: GroupWirdPlan | null;
  members: GroupMemberSummary[];
  recentCompletions: RecentGroupCompletion[];
};

export type DashboardWeekDay = {
  date: string;
  done: boolean;
};

export type DashboardGroup = {
  id: string;
  name: string;
  description: string | null;
  creatorId: string;
  timezone: string;
  isPrivate: boolean;
  role: GroupRole;
  groupToday: string;
  memberCount: number;
  completedTodayCount: number;
  myCompletedToday: boolean;
  myCurrentStreak: number;
  myLongestStreak: number;
  activePlan: GroupWirdPlan | null;
};

export type DashboardActivity = {
  id: string;
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  groupId: string | null;
  groupName: string | null;
  action: string;
  summary: string;
  metadata: ActivityMetadata;
  createdAt: string;
};

export type DashboardSummary = {
  serverToday: string;
  timezone: string;
  stats: {
    groupsCount: number;
    friendsCount: number;
    currentStreak: number;
    longestStreak: number;
    lastCompletedDate: string | null;
    weekDays: DashboardWeekDay[];
  };
  groups: DashboardGroup[];
  recentActivity: DashboardActivity[];
};
