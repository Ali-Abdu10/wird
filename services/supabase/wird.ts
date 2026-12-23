import type { AuthResult } from "@/services/supabase/auth";
import { getSupabaseClient } from "@/services/supabase/client";
import type { GroupWirdPlan, ReadingBookmark, WirdCompletion, WirdUnitType } from "@/types/domain";

function unavailable<T>(): AuthResult<T> {
  return { data: null, error: "Supabase is not configured. Add the authorized development environment first." };
}

function safeError(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export async function createGroupWirdPlan(input: {
  groupId: string;
  unitType: WirdUnitType;
  targetAmount: number;
  startReference?: string;
  effectiveDate: string; // YYYY-MM-DD
  createdBy: string;
}): Promise<AuthResult<GroupWirdPlan>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { data, error } = await supabase
    .from("group_wird_plans")
    .insert({
      group_id: input.groupId,
      unit_type: input.unitType,
      target_amount: input.targetAmount,
      start_reference: input.startReference?.trim() || null,
      effective_date: input.effectiveDate,
      created_by: input.createdBy,
    })
    .select("id, group_id, unit_type, target_amount, start_reference, effective_date, created_by, created_at")
    .single();
  if (error) return { data: null, error: safeError(error, "Could not create wird plan.") };
  return {
    data: {
      id: data.id,
      groupId: data.group_id,
      unitType: data.unit_type as WirdUnitType,
      targetAmount: data.target_amount,
      startReference: data.start_reference,
      effectiveDate: data.effective_date,
      createdBy: data.created_by,
      createdAt: data.created_at,
    },
    error: null,
  };
}

export async function getActiveWirdPlan(groupId: string): Promise<AuthResult<GroupWirdPlan | null>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { data, error } = await supabase
    .from("group_wird_plans")
    .select("id, group_id, unit_type, target_amount, start_reference, effective_date, created_by, created_at")
    .eq("group_id", groupId)
    .order("effective_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) return { data: null, error: safeError(error, "Could not load wird plan.") };
  if (!data) return { data: null, error: null };
  return {
    data: {
      id: data.id,
      groupId: data.group_id,
      unitType: data.unit_type as WirdUnitType,
      targetAmount: data.target_amount,
      startReference: data.start_reference,
      effectiveDate: data.effective_date,
      createdBy: data.created_by,
      createdAt: data.created_at,
    },
    error: null,
  };
}

export async function upsertReadingBookmark(input: {
  userId: string;
  pageNumber: number;
  surahName: string;
  juzNumber: number;
}): Promise<AuthResult<ReadingBookmark>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { data, error } = await supabase
    .from("reading_bookmarks")
    .upsert(
      {
        user_id: input.userId,
        page_number: input.pageNumber,
        surah_name: input.surahName.trim(),
        juz_number: input.juzNumber,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    )
    .select("id, user_id, page_number, surah_name, juz_number, updated_at")
    .single();
  if (error) return { data: null, error: safeError(error, "Could not save bookmark.") };
  return {
    data: {
      id: data.id,
      userId: data.user_id,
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
