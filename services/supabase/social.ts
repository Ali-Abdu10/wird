import type { AuthResult } from "@/services/supabase/auth";
import { getSupabaseClient } from "@/services/supabase/client";
import { safeError, unavailable } from "@/services/supabase/errors";
import type {
  Friendship,
  FriendshipStatus,
  Group,
  GroupInvitation,
  GroupInvitationStatus,
  PublicUserSummary,
} from "@/types/domain";

type GroupRow = {
  id: string;
  name: string;
  description: string | null;
  creator_id: string;
  timezone: string;
  is_private: boolean;
  created_at: string;
  updated_at: string;
};

function mapGroup(row: GroupRow): Group {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    creatorId: row.creator_id,
    timezone: row.timezone,
    isPrivate: row.is_private,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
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

export async function blockUser(targetUserId: string): Promise<AuthResult<{ id: string }>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { data, error } = await supabase.rpc("block_user", {
    target_user_id: targetUserId,
  });
  if (error || !data) return { data: null, error: safeError(error, "Could not block user.") };
  return { data: { id: data as string }, error: null };
}

export async function unblockUser(targetUserId: string): Promise<AuthResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { error } = await supabase.rpc("unblock_user", {
    target_user_id: targetUserId,
  });
  if (error) return { data: null, error: safeError(error, "Could not unblock user.") };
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
  creatorId?: string;
  timezone: string;
}): Promise<AuthResult<Group>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { data, error } = await supabase.rpc("create_group_atomic", {
    group_name: input.name.trim(),
    group_description: input.description?.trim() || null,
    group_timezone: input.timezone,
  });
  if (error || !data) return { data: null, error: safeError(error, "Could not create group.") };
  return { data: mapGroup(data as GroupRow), error: null };
}

export async function updateGroupDetails(input: {
  groupId: string;
  name: string;
  description?: string;
  timezone?: string;
}): Promise<AuthResult<Group>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { data, error } = await supabase.rpc("update_group_details", {
    target_group_id: input.groupId,
    group_name: input.name.trim(),
    group_description: input.description?.trim() || null,
    group_timezone: input.timezone ?? null,
  });
  if (error || !data) return { data: null, error: safeError(error, "Could not update group.") };
  return { data: mapGroup(data as GroupRow), error: null };
}

export async function leaveGroup(groupId: string): Promise<AuthResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { error } = await supabase.rpc("leave_group", {
    target_group_id: groupId,
  });
  if (error) return { data: null, error: safeError(error, "Could not leave group.") };
  return { data: true, error: null };
}

export async function removeGroupMember(groupId: string, userId: string): Promise<AuthResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { error } = await supabase.rpc("remove_group_member", {
    target_group_id: groupId,
    target_user_id: userId,
  });
  if (error) return { data: null, error: safeError(error, "Could not remove member.") };
  return { data: true, error: null };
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
    data: (data ?? []).map((row) => mapGroup(row as GroupRow)),
    error: null,
  };
}

export async function inviteFriendToGroup(groupId: string, inviteeId: string): Promise<AuthResult<{ id: string }>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { data, error } = await supabase.rpc("invite_friend_to_group", {
    target_group_id: groupId,
    target_invitee_id: inviteeId,
  });
  if (error || !data) return { data: null, error: safeError(error, "Could not send group invitation.") };
  return { data: { id: data as string }, error: null };
}

export async function respondToGroupInvitation(
  invitationId: string,
  status: Extract<GroupInvitationStatus, "accepted" | "declined">,
): Promise<AuthResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { error } = await supabase.rpc("respond_to_group_invitation", {
    target_invitation_id: invitationId,
    response_status: status,
  });
  if (error) return { data: null, error: safeError(error, "Could not respond to group invitation.") };
  return { data: true, error: null };
}

export async function cancelGroupInvitation(invitationId: string): Promise<AuthResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { error } = await supabase.rpc("cancel_group_invitation", {
    target_invitation_id: invitationId,
  });
  if (error) return { data: null, error: safeError(error, "Could not cancel group invitation.") };
  return { data: true, error: null };
}

export async function listMyGroupInvitations(): Promise<AuthResult<GroupInvitation[]>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { data, error } = await supabase.rpc("list_my_group_invitations");
  if (error) return { data: null, error: safeError(error, "Could not load group invitations.") };
  return {
    data: (data ?? []).map((row: {
      invitation_id: string;
      group_id: string;
      group_name: string;
      group_description: string | null;
      group_timezone: string;
      inviter_id: string;
      inviter_username: string;
      inviter_display_name: string;
      inviter_avatar_url: string | null;
      invitee_id: string;
      invitee_username: string;
      invitee_display_name: string;
      invitee_avatar_url: string | null;
      status: string;
      created_at: string;
      updated_at: string;
      responded_at: string | null;
    }) => ({
      id: row.invitation_id,
      groupId: row.group_id,
      groupName: row.group_name,
      groupDescription: row.group_description,
      groupTimezone: row.group_timezone,
      inviter: {
        id: row.inviter_id,
        username: row.inviter_username,
        displayName: row.inviter_display_name,
        avatarUrl: row.inviter_avatar_url,
      },
      invitee: {
        id: row.invitee_id,
        username: row.invitee_username,
        displayName: row.invitee_display_name,
        avatarUrl: row.invitee_avatar_url,
      },
      status: row.status as GroupInvitationStatus,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      respondedAt: row.responded_at,
    })),
    error: null,
  };
}
