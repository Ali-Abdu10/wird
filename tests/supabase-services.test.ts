import { beforeEach, describe, expect, it, vi } from "vitest";

const { getSupabaseClientMock } = vi.hoisted(() => ({
  getSupabaseClientMock: vi.fn(),
}));

vi.mock("@/services/supabase/client", () => ({
  getSupabaseClient: getSupabaseClientMock,
  supabase: null,
}));

vi.mock("@/config/deep-links", () => ({
  AUTH_CALLBACK_URL: "wird://auth/callback",
  PASSWORD_RECOVERY_URL: "wird://auth/callback?type=recovery",
}));

import {
  deleteAccount,
  getProfile,
  login,
  register,
  requestPasswordReset,
  resendVerification,
} from "../services/supabase/auth";
import {
  getUnreadNotificationCount,
  listActivityEvents,
  listNotifications,
  markAllNotificationsRead,
  upsertNotificationPreferences,
  upsertPushToken,
} from "../services/supabase/notifications";
import {
  blockUser,
  createGroup,
  inviteFriendToGroup,
  respondToGroupInvitation,
  searchUsersByUsername,
  sendFriendRequest,
  unblockUser,
} from "../services/supabase/social";
import {
  createGroupWirdPlan,
  getActiveWirdPlan,
  getReadingBookmark,
  recordWirdCompletion,
  upsertReadingBookmark,
} from "../services/supabase/wird";

function createQueryChain(result: { data?: unknown; error?: unknown; count?: number | null }) {
  const chain: Record<string, unknown> = {};
  for (const method of ["select", "eq", "order", "limit", "update", "delete", "upsert"]) {
    chain[method] = vi.fn(() => chain);
  }
  chain.maybeSingle = vi.fn().mockResolvedValue(result);
  chain.single = vi.fn().mockResolvedValue(result);
  chain.then = (resolve: (value: unknown) => unknown, reject?: (reason: unknown) => unknown) =>
    Promise.resolve(result).then(resolve, reject);
  return chain;
}

describe("services/supabase (mocked)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns safe unavailable message when Supabase client is not configured", async () => {
    getSupabaseClientMock.mockReturnValue(null);

    const results = await Promise.all([
      login("user@example.com", "secret"),
      searchUsersByUsername("ali"),
      createGroup({ name: "Fajr Circle", timezone: "UTC" }),
      recordWirdCompletion("group-1"),
      listNotifications("user-1"),
    ]);

    for (const res of results) {
      expect(res.data).toBeNull();
      expect(res.error).toBeTruthy();
      expect(res.error).not.toMatch(/postgres|sql|relation/i);
    }
  });

  describe("auth service", () => {
    it("normalizes email and passes AUTH_CALLBACK_URL on register", async () => {
      const signUp = vi.fn().mockResolvedValue({
        data: { user: { id: "u1" }, session: null },
        error: null,
      });
      getSupabaseClientMock.mockReturnValue({ auth: { signUp } });

      const res = await register({
        email: "  Ali@Example.COM ",
        password: "StrongPassword123!",
        displayName: " Ali ",
        username: " ali_1 ",
        timezone: "Asia/Riyadh",
      });

      expect(res).toEqual({
        data: { user: { id: "u1" }, needsVerification: true },
        error: null,
      });
      expect(signUp).toHaveBeenCalledWith({
        email: "ali@example.com",
        password: "StrongPassword123!",
        options: {
          emailRedirectTo: "wird://auth/callback",
          data: { display_name: "Ali", username: "ali_1", timezone: "Asia/Riyadh" },
        },
      });
    });

    it("passes callback URLs for resendVerification and requestPasswordReset", async () => {
      const resend = vi.fn().mockResolvedValue({ error: null });
      const resetPasswordForEmail = vi.fn().mockResolvedValue({ error: null });
      getSupabaseClientMock.mockReturnValue({ auth: { resend, resetPasswordForEmail } });

      expect(await resendVerification("USER@EXAMPLE.COM")).toEqual({ data: true, error: null });
      expect(resend).toHaveBeenCalledWith({
        type: "signup",
        email: "user@example.com",
        options: { emailRedirectTo: "wird://auth/callback" },
      });

      expect(await requestPasswordReset("USER@EXAMPLE.COM")).toEqual({ data: true, error: null });
      expect(resetPasswordForEmail).toHaveBeenCalledWith("user@example.com", {
        redirectTo: "wird://auth/callback?type=recovery",
      });
    });

    it("maps profile rows and hides raw database errors", async () => {
      const okChain = createQueryChain({
        data: {
          id: "u1",
          username: "ali",
          display_name: "Ali",
          avatar_url: null,
          timezone: "UTC",
          created_at: "2026-01-01T00:00:00Z",
          updated_at: "2026-01-01T00:00:00Z",
        },
        error: null,
      });
      getSupabaseClientMock.mockReturnValue({ from: vi.fn(() => okChain) });
      const ok = await getProfile("u1");
      expect(ok.error).toBeNull();
      expect(ok.data?.displayName).toBe("Ali");

      const errChain = createQueryChain({
        data: null,
        error: { message: 'relation "public.profiles" violates row-level security' },
      });
      getSupabaseClientMock.mockReturnValue({ from: vi.fn(() => errChain) });
      const fail = await getProfile("u1");
      expect(fail.data).toBeNull();
      expect(fail.error).not.toMatch(/relation|row-level security/i);
    });

    it("deletes account even when avatar storage cleanup fails", async () => {
      const rpc = vi.fn().mockResolvedValue({ error: null });
      const signOut = vi.fn().mockResolvedValue({ error: null });
      getSupabaseClientMock.mockReturnValue({
        storage: {
          from: vi.fn(() => ({
            list: vi.fn().mockRejectedValue(new Error("storage offline")),
            remove: vi.fn(),
          })),
        },
        rpc,
        auth: { signOut },
      });

      const res = await deleteAccount("u1");
      expect(res).toEqual({ data: true, error: null });
      expect(rpc).toHaveBeenCalledWith("delete_my_account");
      expect(signOut).toHaveBeenCalledOnce();
    });
  });

  describe("social service", () => {
    it("skips RPC lookup when search query is shorter than 2 characters", async () => {
      const rpc = vi.fn();
      getSupabaseClientMock.mockReturnValue({ rpc });

      const res = await searchUsersByUsername(" a ");
      expect(res).toEqual({ data: [], error: null });
      expect(rpc).not.toHaveBeenCalled();
    });

    it("uses atomic RPC for group creation and hides raw SQL errors", async () => {
      const rpc = vi.fn().mockResolvedValueOnce({
        data: {
          id: "g1",
          name: "Fajr Circle",
          description: "Daily page",
          creator_id: "u1",
          timezone: "Asia/Riyadh",
          is_private: true,
          created_at: "2026-12-01T00:00:00Z",
          updated_at: "2026-12-01T00:00:00Z",
        },
        error: null,
      });
      getSupabaseClientMock.mockReturnValue({ rpc });

      const created = await createGroup({
        name: "  Fajr Circle ",
        description: " Daily page ",
        timezone: "Asia/Riyadh",
      });
      expect(created.error).toBeNull();
      expect(created.data?.id).toBe("g1");
      expect(rpc).toHaveBeenCalledWith("create_group_atomic", {
        group_name: "Fajr Circle",
        group_description: "Daily page",
        group_timezone: "Asia/Riyadh",
      });

      rpc.mockResolvedValueOnce({
        data: null,
        error: { message: 'insert into "public.groups" failed syntax error' },
      });
      const failed = await createGroup({ name: "Test", timezone: "UTC" });
      expect(failed.data).toBeNull();
      expect(failed.error).not.toMatch(/insert into|syntax error/i);
    });

    it("routes friend requests, blocking, and group invitations through RPCs", async () => {
      const rpc = vi
        .fn()
        .mockResolvedValueOnce({ data: "f1", error: null })
        .mockResolvedValueOnce({ data: "b1", error: null })
        .mockResolvedValueOnce({ error: null })
        .mockResolvedValueOnce({ data: "inv1", error: null })
        .mockResolvedValueOnce({ error: null });
      getSupabaseClientMock.mockReturnValue({ rpc });

      expect(await sendFriendRequest("u1", "u2")).toEqual({ data: { id: "f1" }, error: null });
      expect(await blockUser("u2")).toEqual({ data: { id: "b1" }, error: null });
      expect(await unblockUser("u2")).toEqual({ data: true, error: null });
      expect(await inviteFriendToGroup("g1", "u2")).toEqual({ data: { id: "inv1" }, error: null });
      expect(await respondToGroupInvitation("inv1", "accepted")).toEqual({
        data: true,
        error: null,
      });

      expect(rpc).toHaveBeenNthCalledWith(1, "send_friend_request", { target_user_id: "u2" });
      expect(rpc).toHaveBeenNthCalledWith(2, "block_user", { target_user_id: "u2" });
      expect(rpc).toHaveBeenNthCalledWith(3, "unblock_user", { target_user_id: "u2" });
      expect(rpc).toHaveBeenNthCalledWith(4, "invite_friend_to_group", {
        target_group_id: "g1",
        target_invitee_id: "u2",
      });
      expect(rpc).toHaveBeenNthCalledWith(5, "respond_to_group_invitation", {
        target_invitation_id: "inv1",
        response_status: "accepted",
      });
    });
  });

  describe("wird service", () => {
    it("never passes a client date when calling record_wird_completion RPC", async () => {
      const rpc = vi.fn().mockResolvedValue({
        data: {
          id: "c1",
          group_id: "g1",
          user_id: "u1",
          wird_date: "2026-12-30",
          completed_at: "2026-12-30T05:00:00Z",
        },
        error: null,
      });
      getSupabaseClientMock.mockReturnValue({ rpc });

      const res = await recordWirdCompletion("g1");
      expect(res.data?.wirdDate).toBe("2026-12-30");
      expect(rpc).toHaveBeenCalledWith("record_wird_completion", { target_group_id: "g1" });
    });

    it("maps createGroupWirdPlan and getActiveWirdPlan via server RPCs", async () => {
      const planRow = {
        id: "p1",
        group_id: "g1",
        unit_type: "ayahs",
        target_amount: 50,
        start_reference: "Al-Baqarah 1",
        effective_date: "2026-12-30",
        created_by: "u1",
        created_at: "2026-12-30T00:00:00Z",
      };
      const maybeSingle = vi.fn().mockResolvedValue({ data: planRow, error: null });
      const rpc = vi
        .fn()
        .mockResolvedValueOnce({ data: planRow, error: null })
        .mockReturnValueOnce({ maybeSingle });
      getSupabaseClientMock.mockReturnValue({ rpc });

      const created = await createGroupWirdPlan({
        groupId: "g1",
        unitType: "ayahs",
        targetAmount: 50,
        startReference: " Al-Baqarah 1 ",
      });
      expect(created.data?.targetAmount).toBe(50);
      expect(rpc).toHaveBeenNthCalledWith(1, "create_group_wird_plan", {
        target_group_id: "g1",
        p_unit_type: "ayahs",
        p_target_amount: 50,
        p_start_reference: "Al-Baqarah 1",
        p_effective_date: null,
      });

      const active = await getActiveWirdPlan("g1");
      expect(active.data?.unitType).toBe("ayahs");
      expect(rpc).toHaveBeenNthCalledWith(2, "get_active_wird_plan", { target_group_id: "g1" });
    });

    it("reads and upserts unified reading bookmarks", async () => {
      const bookmarkRow = {
        id: "bm1",
        user_id: "u1",
        surah_number: 2,
        ayah_number: 255,
        page_number: 42,
        surah_name: "Al-Baqarah",
        juz_number: 3,
        updated_at: "2026-12-30T08:00:00Z",
      };
      const chain = createQueryChain({ data: bookmarkRow, error: null });
      const from = vi.fn(() => chain);
      getSupabaseClientMock.mockReturnValue({ from });

      const fetched = await getReadingBookmark("u1");
      expect(fetched.data?.surahNumber).toBe(2);
      expect(fetched.data?.ayahNumber).toBe(255);

      const saved = await upsertReadingBookmark({
        userId: "u1",
        surahNumber: 2,
        ayahNumber: 255,
        pageNumber: 42,
        surahName: " Al-Baqarah ",
        juzNumber: 3,
        updatedAt: "2026-12-30T08:00:00Z",
      });
      expect(saved.data?.surahName).toBe("Al-Baqarah");
      expect(from).toHaveBeenCalledWith("reading_bookmarks");
    });
  });

  describe("notifications service", () => {
    it("counts unread notifications and marks all read via RPC", async () => {
      const countChain = createQueryChain({ count: 3, error: null });
      const rpc = vi.fn().mockResolvedValue({ data: 3, error: null });
      getSupabaseClientMock.mockReturnValue({
        from: vi.fn(() => countChain),
        rpc,
      });

      expect(await getUnreadNotificationCount("u1")).toEqual({ data: 3, error: null });
      expect(await markAllNotificationsRead()).toEqual({ data: 3, error: null });
      expect(rpc).toHaveBeenCalledWith("mark_all_notifications_read");
    });

    it("maps activity feed metadata and persists preferences and push tokens", async () => {
      const rpc = vi.fn().mockResolvedValue({
        data: [
          {
            id: "a1",
            user_id: "u1",
            username: "ali",
            display_name: "Ali",
            avatar_url: null,
            group_id: "g1",
            group_name: "Fajr",
            action: "streak_milestone",
            summary: "Reached a 7-day streak!",
            metadata: { days: 7, group_name: "Fajr" },
            created_at: "2026-12-30T00:00:00Z",
          },
        ],
        error: null,
      });
      const prefChain = createQueryChain({
        data: {
          reminder_enabled: true,
          reminder_hour: 6,
          reminder_minute: 30,
          quiet_encouragement: true,
          updated_at: "2026-12-30T00:00:00Z",
        },
        error: null,
      });
      const tokenChain = createQueryChain({ error: null });
      const from = vi.fn((table: string) =>
        table === "notification_preferences" ? prefChain : tokenChain,
      );
      getSupabaseClientMock.mockReturnValue({ rpc, from });

      const feed = await listActivityEvents(20);
      expect(feed.data?.[0]?.metadata).toEqual({ days: 7, group_name: "Fajr" });

      const prefs = await upsertNotificationPreferences("u1", {
        reminderEnabled: true,
        reminderHour: 6,
        reminderMinute: 30,
        quietEncouragement: true,
      });
      expect(prefs.data?.reminderHour).toBe(6);

      const tok = await upsertPushToken({
        userId: "u1",
        token: " ExponentPushToken[abc] ",
        platform: "android",
        timezone: "Asia/Riyadh",
      });
      expect(tok).toEqual({ data: true, error: null });
    });
  });
});
