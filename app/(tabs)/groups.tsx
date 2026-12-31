import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";

import {
  AppModal,
  Avatar,
  Badge,
  Card,
  Divider,
  EmptyState,
  FeedbackBanner,
  PrimaryButton,
  Screen,
  ScreenHeader,
  SecondaryButton,
  SectionHeader,
  Skeleton,
  TextInputField,
} from "@/components/ui";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import { shortInitials } from "@/lib/format";
import { useLocalization } from "@/lib/localization-provider";
import {
  createGroup,
  listMyGroupInvitations,
  listMyGroups,
  respondToGroupInvitation,
} from "@/services/supabase/social";
import { radii, spacing, typography } from "@/theme";
import type { Group, GroupInvitation } from "@/types/domain";

export default function GroupsScreen() {
  const { session, profile } = useAuth();
  const { language, isRTL } = useLocalization();
  const isAr = language === "ar";
  const colors = useColors();
  const userId = session?.user?.id ?? "";
  const textAlign = isRTL ? "right" : "left";
  const writingDirection = isRTL ? "rtl" : "ltr";

  const [groups, setGroups] = useState<Group[]>([]);
  const [invitations, setInvitations] = useState<GroupInvitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);
  const [busyInviteId, setBusyInviteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const [groupsRes, invitesRes] = await Promise.all([
      listMyGroups(),
      listMyGroupInvitations(),
    ]);
    if (groupsRes.error) {
      setError(groupsRes.error);
      setGroups([]);
    } else {
      setGroups(groupsRes.data ?? []);
    }
    if (!invitesRes.error) {
      setInvitations(invitesRes.data ?? []);
    }
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const incomingInvites = useMemo(
    () =>
      invitations.filter(
        (inv) => inv.status === "pending" && inv.invitee.id === userId,
      ),
    [invitations, userId],
  );

  const handleRespondInvite = async (
    invitationId: string,
    status: "accepted" | "declined",
  ) => {
    setBusyInviteId(invitationId);
    setError(null);
    setFeedback(null);
    const result = await respondToGroupInvitation(invitationId, status);
    setBusyInviteId(null);
    if (result.error) {
      setError(result.error);
      return;
    }
    setFeedback(
      status === "accepted"
        ? isAr
          ? "تم قبول الدعوة والانضمام إلى المجموعة."
          : "Invitation accepted. You joined the group."
        : isAr
          ? "تم رفض الدعوة."
          : "Invitation declined.",
    );
    await load();
  };

  const handleCreate = async () => {
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError(
        isAr
          ? "يجب أن يكون اسم المجموعة حرفين على الأقل."
          : "Group name must be at least 2 characters.",
      );
      return;
    }
    if (!userId) return;
    setCreating(true);
    setError(null);
    setFeedback(null);
    const result = await createGroup({
      name: trimmed,
      description: description.trim() || undefined,
      timezone: profile?.timezone ?? "UTC",
    });
    setCreating(false);
    if (result.error || !result.data) {
      setError(
        result.error ?? (isAr ? "تعذّر إنشاء المجموعة." : "Could not create group."),
      );
      return;
    }
    setName("");
    setDescription("");
    setShowCreate(false);
    await load();
  };

  return (
    <Screen>
      <View style={{ gap: spacing.xxl }}>
        <ScreenHeader
          eyebrow={isAr ? "وتيرة مشتركة" : "Shared rhythm"}
          title={isAr ? "المجموعات" : "Groups"}
          actionIcon="add"
          actionVariant="filled"
          actionLabel={isAr ? "مجموعة جديدة" : "New group"}
          onAction={() => setShowCreate(true)}
        />

        <Card style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: spacing.md }}>
            <View style={{ flex: 1, gap: spacing.xs }}>
              <Text
                style={[
                  typography.eyebrow,
                  {
                    color: colors.primaryText,
                    textAlign,
                    writingDirection,
                    letterSpacing: isRTL ? 0 : 1.5,
                    textTransform: isRTL ? "none" : "uppercase",
                  },
                ]}
              >
                {isAr ? "حلقات قراءة خاصة" : "PRIVATE READING CIRCLES"}
              </Text>
              <Text
                style={[
                  typography.display,
                  { color: colors.textPrimary, textAlign, writingDirection },
                ]}
              >
                {groups.length}
              </Text>
            </View>
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: radii.control,
                backgroundColor: colors.surfaceSecondary,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name="people-circle-outline" size={24} color={colors.primaryText} />
            </View>
          </View>
          <Text style={[typography.caption, { color: colors.textSecondary, textAlign, writingDirection }]}>
            {isAr
              ? "وتيرة قراءة مشتركة تعينك على الثبات، بلا منافسة."
              : "A shared rhythm, never a competition."}
          </Text>
        </Card>

        {feedback ? <FeedbackBanner message={feedback} tone="success" /> : null}

        {error ? (
          <FeedbackBanner
            message={error}
            tone="error"
            actionLabel={isAr ? "إعادة المحاولة" : "Retry"}
            onAction={() => void load()}
          />
        ) : null}

        {loading ? (
          <View style={{ gap: spacing.md }}>
            <Skeleton height={18} width="40%" />
            <Card>
              <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                <Skeleton height={44} width={44} borderRadius={22} />
                <View style={{ flex: 1, gap: spacing.sm }}>
                  <Skeleton height={16} width="55%" />
                  <Skeleton height={12} width="75%" />
                </View>
              </View>
            </Card>
          </View>
        ) : (
          <>
            {incomingInvites.length > 0 ? (
              <View>
                <SectionHeader
                  title={
                    isAr
                      ? `دعوات المجموعات (${incomingInvites.length})`
                      : `Group invitations (${incomingInvites.length})`
                  }
                />
                <Card style={{ gap: spacing.lg }}>
                  {incomingInvites.map((invite, idx) => (
                    <View key={invite.id} style={{ gap: spacing.md }}>
                      {idx > 0 ? <Divider /> : null}
                      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                        <Avatar
                          initials={shortInitials(invite.groupId, invite.groupName)}
                          tone="brass"
                          size={44}
                        />
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text style={[typography.bodyStrong, { color: colors.textPrimary, textAlign, writingDirection }]}>
                            {invite.groupName}
                          </Text>
                          <Text style={[typography.caption, { color: colors.textSecondary, textAlign, writingDirection }]}>
                            {isAr
                              ? `دعوة من ${invite.inviter.displayName}`
                              : `Invited by ${invite.inviter.displayName}`}
                          </Text>
                        </View>
                      </View>
                      <View style={{ flexDirection: "row", gap: spacing.md }}>
                        <View style={{ flex: 1 }}>
                          <PrimaryButton
                            title={isAr ? "قبول" : "Accept"}
                            loading={busyInviteId === invite.id}
                            disabled={busyInviteId === invite.id}
                            onPress={() =>
                              void handleRespondInvite(invite.id, "accepted")
                            }
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <SecondaryButton
                            title={isAr ? "رفض" : "Decline"}
                            disabled={busyInviteId === invite.id}
                            onPress={() =>
                              void handleRespondInvite(invite.id, "declined")
                            }
                          />
                        </View>
                      </View>
                    </View>
                  ))}
                </Card>
              </View>
            ) : null}

            <View>
              <SectionHeader
                title={
                  isAr
                    ? `${groups.length} مجموعات نشطة`
                    : `${groups.length} active groups`
                }
              />
              {groups.length > 0 ? (
                <View style={{ gap: spacing.md }}>
                  {groups.map((group) => (
                    <Pressable
                      key={group.id}
                      accessibilityRole="button"
                      onPress={() => router.push(`/group/${group.id}` as never)}
                      style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
                    >
                      <Card style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                        <Avatar
                          initials={shortInitials(group.id, group.name)}
                          tone="primary"
                          size={44}
                        />
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text style={[typography.bodyStrong, { color: colors.textPrimary, textAlign, writingDirection }]}>
                            {group.name}
                          </Text>
                          <Text style={[typography.caption, { color: colors.textSecondary, textAlign, writingDirection }]}>
                            {group.description ||
                              (isAr
                                ? `المنطقة الزمنية: ${group.timezone}`
                                : `Timezone: ${group.timezone}`)}
                          </Text>
                        </View>
                        <View style={{ alignItems: isRTL ? "flex-start" : "flex-end", gap: spacing.xs }}>
                          <Badge label={isAr ? "خاصة" : "Private"} tone="primary" />
                          <Ionicons
                            name={isRTL ? "chevron-back" : "chevron-forward"}
                            size={16}
                            color={colors.textSecondary}
                          />
                        </View>
                      </Card>
                    </Pressable>
                  ))}
                </View>
              ) : (
                <EmptyState
                  icon="people-circle-outline"
                  title={isAr ? "لا توجد مجموعات بعد" : "No groups yet"}
                  description={
                    isAr
                      ? "أنشئ مجموعة خاصة لمشاركة وردك اليومي مع من تثق بهم."
                      : "Create a private group to share a daily Quran wird with people you trust."
                  }
                  actionLabel={isAr ? "إنشاء أول مجموعة" : "Create your first group"}
                  onAction={() => setShowCreate(true)}
                />
              )}
            </View>
          </>
        )}
      </View>

      <AppModal
        visible={showCreate}
        onClose={() => setShowCreate(false)}
        presentation="sheet"
        title={isAr ? "إنشاء مجموعة" : "Create a group"}
      >
        <TextInputField
          label={isAr ? "اسم المجموعة" : "Group name"}
          value={name}
          onChangeText={setName}
          placeholder={isAr ? "مثال: ورد الفجر" : "e.g. Morning pages"}
        />
        <TextInputField
          label={isAr ? "وصف مختصر (اختياري)" : "Description (optional)"}
          value={description}
          onChangeText={setDescription}
          placeholder={
            isAr
              ? "ملاحظة قصيرة عن وتيرة القراءة"
              : "A short note about your reading rhythm"
          }
        />
        <Text style={[typography.caption, { color: colors.textSecondary, textAlign, writingDirection }]}>
          {isAr
            ? `تستخدم المجموعة منطقتك الزمنية: ${profile?.timezone ?? "UTC"}.`
            : `Your group's daily window uses timezone: ${profile?.timezone ?? "UTC"}.`}
        </Text>
        <PrimaryButton
          title={
            creating
              ? isAr
                ? "جارٍ الإنشاء…"
                : "Creating…"
              : isAr
                ? "إنشاء المجموعة"
                : "Create group"
          }
          loading={creating}
          onPress={() => void handleCreate()}
        />
      </AppModal>
    </Screen>
  );
}
