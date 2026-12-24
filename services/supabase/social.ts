import { getSupabaseClient } from "@/services/supabase/client";
import type { AuthResult } from "@/services/supabase/auth";
import type { Friendship, FriendshipStatus, Group, PublicUserSummary } from "@/types/domain";

function unavailable<T>(): AuthResult<T> {
  return { data: null, error: "Supabase is not configured. Add the authorized development environment first." };
}

function safeError(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export async function searchUsersByUsername(query: string): Promise<AuthResult<PublicUserSummary[]>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const trimmed = query.trim();
  if (trimmed.length < 2) return { data: [], error: null };
  const { data, error } = await supabase.rpc("search_users_by_username", { query_text: trimmed });
  if (error) return { data: null, error: safeError(error, "Could not search users.") };
  return {
    data: (data ?? []).map((row: { id: string; username: string; display_name: string; avatar_url: string | null }) => ({
      id: row.id,
      username: row.username,
      displayName: row.display_name,
      avatarUrl: row.avatar_url,
    })),
    error: null,
  };
}

export async function sendFriendRequest(_requesterId: string, addresseeId: string): Promise<AuthResult<{ id: string }>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { data, error } = await supabase.rpc("send_friend_request", {
    target_user_id: addresseeId,
  });
  if (error) return { data: null, error: safeError(error, "Could not send friend request.") };
  return { data: { id: data as string }, error: null };
}

export async function respondToFriendRequest(
  friendshipId: string,
  status: Extract<FriendshipStatus, "accepted" | "rejected">,
): Promise<AuthResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { error } = await supabase.rpc("respond_to_friend_request", {
    target_friendship_id: friendshipId,
    response_status: status,
  });
  if (error) return { data: null, error: safeError(error, "Could not update friend request.") };
  return { data: true, error: null };
}

export async function cancelFriendRequest(friendshipId: string): Promise<AuthResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { error } = await supabase.rpc("cancel_friend_request", {
    target_friendship_id: friendshipId,
  });
  if (error) return { data: null, error: safeError(error, "Could not cancel friend request.") };
  return { data: true, error: null };
}

export async function removeFriend(friendshipId: string): Promise<AuthResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { error } = await supabase.rpc("remove_friend", {
    target_friendship_id: friendshipId,
  });
  if (error) return { data: null, error: safeError(error, "Could not remove friend.") };
  return { data: true, error: null };
}

export async function listFriendships(_userId: string): Promise<AuthResult<Friendship[]>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { data, error } = await supabase.rpc("list_my_friendships");
  if (error) return { data: null, error: safeError(error, "Could not load friends.") };
  return {
    data: (data ?? []).map((row: {
      friendship_id: string;
      requester_id: string;
      addressee_id: string;
      status: string;
      created_at: string;
      updated_at: string;
      peer_id: string;
      peer_username: string;
      peer_display_name: string;
      peer_avatar_url: string | null;
    }) => ({
      id: row.friendship_id,
      requesterId: row.requester_id,
      addresseeId: row.addressee_id,
      status: row.status as FriendshipStatus,
      peer: {
        id: row.peer_id,
        username: row.peer_username,
        displayName: row.peer_display_name,
        avatarUrl: row.peer_avatar_url,
      },
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    })),
    error: null,
  };
}

export async function createGroup(input: {
  name: string;
  description?: string;
  creatorId: string;
  timezone: string;
}): Promise<AuthResult<Group>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { data, error } = await supabase
    .from("groups")
    .insert({
      name: input.name.trim(),
      description: input.description?.trim() || null,
      creator_id: input.creatorId,
      timezone: input.timezone,
      is_private: true,
    })
    .select("id, name, description, creator_id, timezone, is_private, created_at, updated_at")
    .single();
  if (error) return { data: null, error: safeError(error, "Could not create group.") };

  // Add creator as owner member
  await supabase
    .from("group_members")
    .insert({ group_id: data.id, user_id: input.creatorId, role: "owner" });

  return {
    data: {
      id: data.id,
      name: data.name,
      description: data.description,
      creatorId: data.creator_id,
      timezone: data.timezone,
      isPrivate: data.is_private,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    },
    error: null,
  };
}

export async function listMyGroups(): Promise<AuthResult<Group[]>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { data, error } = await supabase
    .from("groups")
    .select("id, name, description, creator_id, timezone, is_private, created_at, updated_at")
    .order("created_at", { ascending: false });
  if (error) return { data: null, error: safeError(error, "Could not load groups.") };
  return {
    data: (data ?? []).map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description,
      creatorId: row.creator_id,
      timezone: row.timezone,
      isPrivate: row.is_private,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    })),
    error: null,
  };
}

export async function inviteGroupMember(groupId: string, userId: string): Promise<AuthResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { error } = await supabase
    .from("group_members")
    .insert({ group_id: groupId, user_id: userId, role: "member" });
  if (error) return { data: null, error: safeError(error, "Could not add member to group.") };
  return { data: true, error: null };
}
