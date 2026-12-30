import type { AuthResult } from "@/services/supabase/auth";
import { getSupabaseClient } from "@/services/supabase/client";
import { safeError, unavailable } from "@/services/supabase/errors";
import type {
  DashboardSummary,
  GroupRole,
  GroupSummary,
  GroupWirdPlan,
  ReadingBookmark,
  WirdCompletion,
  WirdUnitType,
} from "@/types/domain";

type PlanRow = {
  id: string;
  group_id: string;
  unit_type: string;
  target_amount: number;
  start_reference: string | null;
  effective_date: string;
  created_by: string | null;
  created_at: string;
};

function mapPlan(row: PlanRow): GroupWirdPlan {
  return {
    id: row.id,
    groupId: row.group_id,
    unitType: row.unit_type as WirdUnitType,
    targetAmount: row.target_amount,
    startReference: row.start_reference,
    effectiveDate: row.effective_date,
    createdBy: row.created_by ?? "",
    createdAt: row.created_at,
  };
}

export async function createGroupWirdPlan(input: {
  groupId: string;
  unitType: WirdUnitType;
  targetAmount: number;
  startReference?: string;
  effectiveDate?: string; // YYYY-MM-DD in group timezone; defaults on server when omitted
  createdBy?: string;
}): Promise<AuthResult<GroupWirdPlan>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { data, error } = await supabase.rpc("create_group_wird_plan", {
    target_group_id: input.groupId,
    p_unit_type: input.unitType,
    p_target_amount: input.targetAmount,
    p_start_reference: input.startReference?.trim() || null,
    p_effective_date: input.effectiveDate ?? null,
  });
  if (error || !data) return { data: null, error: safeError(error, "Could not create wird plan.") };
  return { data: mapPlan(data as PlanRow), error: null };
}

export async function getActiveWirdPlan(groupId: string): Promise<AuthResult<GroupWirdPlan | null>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  // Server RPC filters effective_date <= group_today in the group's timezone.
  const { data, error } = await supabase
    .rpc("get_active_wird_plan", { target_group_id: groupId })
    .maybeSingle();
  if (error) return { data: null, error: safeError(error, "Could not load wird plan.") };
  if (!data) return { data: null, error: null };
  return { data: mapPlan(data as PlanRow), error: null };
}

export async function getGroupSummary(groupId: string): Promise<AuthResult<GroupSummary>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { data, error } = await supabase.rpc("get_group_summary", {
    target_group_id: groupId,
  });
  if (error || !data) return { data: null, error: safeError(error, "Could not load group summary.") };

  const raw = data as {
    server_today: string;
    group: {
      id: string;
      name: string;
      description: string | null;
      creator_id: string;
      timezone: string;
      is_private: boolean;
      created_at: string;
      updated_at: string;
    };
    active_plan: PlanRow | null;
    upcoming_plan: PlanRow | null;
    members: Array<{
      group_id: string;
      user_id: string;
      role: string;
      joined_at: string;
      username: string;
      display_name: string;
      avatar_url: string | null;
      completed_today: boolean;
      current_streak: number;
      longest_streak: number;
      last_completed_date: string | null;
    }>;
    recent_completions: Array<{
      id: string;
      group_id: string;
      user_id: string;
      username: string;
      display_name: string;
      avatar_url: string | null;
      wird_date: string;
      completed_at: string;
    }>;
  };

  return {
    data: {
      serverToday: raw.server_today,
      group: {
        id: raw.group.id,
        name: raw.group.name,
        description: raw.group.description,
        creatorId: raw.group.creator_id,
        timezone: raw.group.timezone,
        isPrivate: raw.group.is_private,
        createdAt: raw.group.created_at,
        updatedAt: raw.group.updated_at,
      },
      activePlan: raw.active_plan ? mapPlan(raw.active_plan) : null,
      upcomingPlan: raw.upcoming_plan ? mapPlan(raw.upcoming_plan) : null,
      members: (raw.members ?? []).map((member) => ({
        groupId: member.group_id,
        userId: member.user_id,
        role: member.role as GroupRole,
        joinedAt: member.joined_at,
        username: member.username,
        displayName: member.display_name,
        avatarUrl: member.avatar_url,
        completedToday: Boolean(member.completed_today),
        currentStreak: Number(member.current_streak ?? 0),
        longestStreak: Number(member.longest_streak ?? 0),
        lastCompletedDate: member.last_completed_date ?? null,
      })),
      recentCompletions: (raw.recent_completions ?? []).map((item) => ({
        id: item.id,
        groupId: item.group_id,
        userId: item.user_id,
        username: item.username,
        displayName: item.display_name,
        avatarUrl: item.avatar_url,
        wirdDate: item.wird_date,
        completedAt: item.completed_at,
      })),
    },
    error: null,
  };
}

export async function getMyDashboard(): Promise<AuthResult<DashboardSummary>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { data, error } = await supabase.rpc("get_my_dashboard");
  if (error || !data) return { data: null, error: safeError(error, "Could not load your dashboard.") };

  const raw = data as {
    server_today: string;
    timezone: string;
    stats: {
      groups_count: number;
      friends_count: number;
      current_streak: number;
      longest_streak: number;
      last_completed_date: string | null;
      week_days: Array<{ date: string; done: boolean }>;
    };
    groups: Array<{
      id: string;
      name: string;
      description: string | null;
      creator_id: string;
      timezone: string;
      is_private: boolean;
      role: string;
      group_today: string;
      member_count: number;
      completed_today_count: number;
      my_completed_today: boolean;
      my_current_streak: number;
      my_longest_streak: number;
      active_plan: PlanRow | null;
    }>;
    recent_activity: {
      id: string;
      user_id: string;
      username: string;
      display_name: string;
      avatar_url: string | null;
      group_id: string | null;
      group_name: string | null;
      action: string;
      summary: string;
      metadata?: { group_name?: string; wird_date?: string; days?: number } | null;
      created_at: string;
    }[];
  };

  return {
    data: {
      serverToday: raw.server_today,
      timezone: raw.timezone,
      stats: {
        groupsCount: Number(raw.stats?.groups_count ?? 0),
        friendsCount: Number(raw.stats?.friends_count ?? 0),
        currentStreak: Number(raw.stats?.current_streak ?? 0),
        longestStreak: Number(raw.stats?.longest_streak ?? 0),
        lastCompletedDate: raw.stats?.last_completed_date ?? null,
        weekDays: (raw.stats?.week_days ?? []).map((day) => ({
          date: day.date,
          done: Boolean(day.done),
        })),
      },
      groups: (raw.groups ?? []).map((group) => ({
        id: group.id,
        name: group.name,
        description: group.description,
        creatorId: group.creator_id,
        timezone: group.timezone,
        isPrivate: group.is_private,
        role: group.role as GroupRole,
        groupToday: group.group_today,
        memberCount: Number(group.member_count ?? 0),
        completedTodayCount: Number(group.completed_today_count ?? 0),
        myCompletedToday: Boolean(group.my_completed_today),
        myCurrentStreak: Number(group.my_current_streak ?? 0),
        myLongestStreak: Number(group.my_longest_streak ?? 0),
        activePlan: group.active_plan ? mapPlan(group.active_plan) : null,
      })),
      recentActivity: (raw.recent_activity ?? []).map((item) => ({
        id: item.id,
        userId: item.user_id,
        username: item.username,
        displayName: item.display_name,
        avatarUrl: item.avatar_url,
        groupId: item.group_id,
        groupName: item.group_name,
        action: item.action,
        summary: item.summary,
        metadata: item.metadata ?? {},
        createdAt: item.created_at,
      })),
    },
    error: null,
  };
}

export async function getReadingBookmark(userId: string): Promise<AuthResult<ReadingBookmark | null>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { data, error } = await supabase
    .from("reading_bookmarks")
    .select("id, user_id, surah_number, ayah_number, page_number, surah_name, juz_number, updated_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) return { data: null, error: safeError(error, "Could not load bookmark.") };
  if (!data) return { data: null, error: null };
  return {
    data: {
      id: data.id,
      userId: data.user_id,
      surahNumber: data.surah_number ?? 1,
      ayahNumber: data.ayah_number ?? 1,
      pageNumber: data.page_number,
      surahName: data.surah_name,
      juzNumber: data.juz_number,
      updatedAt: data.updated_at,
    },
    error: null,
  };
}

export async function upsertReadingBookmark(input: {
  userId: string;
  surahNumber: number;
  ayahNumber: number;
  pageNumber: number;
  surahName: string;
  juzNumber: number;
  updatedAt?: string;
}): Promise<AuthResult<ReadingBookmark>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const updatedAt = input.updatedAt ?? new Date().toISOString();
  const { data, error } = await supabase
    .from("reading_bookmarks")
    .upsert(
      {
        user_id: input.userId,
        surah_number: input.surahNumber,
        ayah_number: input.ayahNumber,
        page_number: input.pageNumber,
        surah_name: input.surahName.trim(),
        juz_number: input.juzNumber,
        updated_at: updatedAt,
      },
      { onConflict: "user_id" },
    )
    .select("id, user_id, surah_number, ayah_number, page_number, surah_name, juz_number, updated_at")
    .single();
  if (error) return { data: null, error: safeError(error, "Could not save bookmark.") };
  return {
    data: {
      id: data.id,
      userId: data.user_id,
      surahNumber: data.surah_number ?? input.surahNumber,
      ayahNumber: data.ayah_number ?? input.ayahNumber,
      pageNumber: data.page_number,
      surahName: data.surah_name,
      juzNumber: data.juz_number,
      updatedAt: data.updated_at,
    },
    error: null,
  };
}

export async function recordWirdCompletion(groupId: string): Promise<AuthResult<WirdCompletion>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  // Server RPC computes today's date in the group's timezone; client never passes a date.
  const { data, error } = await supabase.rpc("record_wird_completion", { target_group_id: groupId });
  if (error || !data) return { data: null, error: safeError(error, "Could not record wird completion.") };
  return {
    data: {
      id: data.id,
      groupId: data.group_id,
      userId: data.user_id,
      wirdDate: data.wird_date,
      completedAt: data.completed_at,
    },
    error: null,
  };
}

export async function listGroupCompletions(groupId: string): Promise<AuthResult<WirdCompletion[]>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { data, error } = await supabase
    .from("wird_completions")
    .select("id, group_id, user_id, wird_date, completed_at")
    .eq("group_id", groupId)
    .order("wird_date", { ascending: false })
    .limit(100);
  if (error) return { data: null, error: safeError(error, "Could not load completions.") };
  return {
    data: (data ?? []).map((row) => ({
      id: row.id,
      groupId: row.group_id,
      userId: row.user_id,
      wirdDate: row.wird_date,
      completedAt: row.completed_at,
    })),
    error: null,
  };
}
