import { Ionicons } from "@expo/vector-icons";
import { Link, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Modal, Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import {
  Avatar,
  Card,
  EmptyState,
  InputField,
  Pill,
  PrimaryButton,
  SecondaryButton,
  SectionHeader,
  Skeleton,
} from "@/components/ui/wird-ui";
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
import type { Group, GroupInvitation } from "@/types/domain";

export default function GroupsScreen() {
  const { session, profile } = useAuth();
  const { language, isRTL } = useLocalization();
  const isAr = language === "ar";
  const colors = useColors();
  const userId = session?.user?.id ?? "";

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
    <AppScreen>
      <View className="gap-6">
        {/* Header */}
        <View className="flex-row items-center justify-between gap-4">
          <View className="flex-1 gap-2">
            <Text className="text-[11px] font-bold uppercase tracking-[2.5px] text-accent">
              {isAr ? "وتيرة مشتركة" : "SHARED RHYTHM"}
            </Text>
            <Text className="text-[34px] font-bold leading-[42px] tracking-[-0.8px] text-foreground">
              {isAr ? "المجموعات" : "Groups"}
            </Text>
            <Text className="text-sm leading-6 text-muted">
              {isAr ? "اجعل الالتزام أسهل حين تتشاركه." : "Make consistency lighter by sharing it."}
            </Text>
          </View>
          <PrimaryButton
            title={isAr ? "مجموعة جديدة" : "New group"}
            icon="add"
            compact
            onPress={() => setShowCreate(true)}
          />
        </View>

        {/* Emerald Brand Summary Banner */}
        <View
          style={{
            backgroundColor: colors.primary,
            shadowColor: colors.primary,
            shadowOffset: { width: 0, height: 10 },
            shadowOpacity: 0.18,
            shadowRadius: 20,
            elevation: 5,
          }}
          className="rounded-3xl p-5"
        >
          <View className="flex-row items-start justify-between gap-3">
            <View className="flex-1 gap-1">
              <Text
                style={{ color: colors.background, opacity: 0.78 }}
                className="text-xs font-bold uppercase tracking-[1.5px]"
              >
                {isAr ? "حلقات قراءة خاصة" : "PRIVATE READING CIRCLES"}
              </Text>
              <Text
                style={{ color: colors.background }}
                className="mt-1 text-[36px] font-bold leading-[44px] tracking-[-1px]"
              >
                {groups.length}
              </Text>
            </View>
            <View
              style={{ backgroundColor: `${colors.accent}38` }}
              className="h-12 w-12 items-center justify-center rounded-2xl"
            >
              <Ionicons name="people-circle-outline" size={26} color={colors.background} />
            </View>
          </View>
          <Text
            style={{ color: colors.background, opacity: 0.85 }}
            className="mt-2 text-sm leading-5"
          >
            {isAr
              ? "وتيرة قراءة مشتركة تعينك على الثبات، بلا منافسة."
              : "A shared rhythm, never a competition."}
          </Text>
        </View>

        {feedback ? (
          <View className="flex-row items-center gap-2 rounded-2xl bg-success/10 p-3.5">
            <Ionicons name="checkmark-circle" size={18} color={colors.success} />
            <Text className="flex-1 text-sm font-bold text-success">{feedback}</Text>
          </View>
        ) : null}

        {/* Error State */}
        {error ? (
          <Card className="gap-3 border-error/30 bg-error/10 p-4">
            <Text className="text-sm leading-5 text-error">{error}</Text>
            <SecondaryButton
              title={isAr ? "إعادة المحاولة" : "Retry"}
              compact
              onPress={() => void load()}
            />
          </Card>
        ) : null}

        {/* List / Loading / Empty */}
        {loading ? (
          <View className="gap-3">
            <Skeleton height={18} width="40%" />
            <Card className="gap-3 p-4">
              <View className="flex-row items-center gap-3">
                <Skeleton height={48} width={48} borderRadius={24} />
                <View className="flex-1 gap-2">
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
                <Card variant="elevated" className="gap-4 p-4">
                  {incomingInvites.map((invite, idx) => (
                    <View
                      key={invite.id}
                      style={
                        idx > 0
                          ? {
                              borderTopWidth: 1,
                              borderTopColor: colors.border,
                              paddingTop: 14,
                            }
                          : undefined
                      }
                      className="gap-3"
                    >
                      <View className="flex-row items-center gap-3">
                        <Avatar
                          initials={shortInitials(invite.groupId, invite.groupName)}
                          color={colors.accent}
                          size={44}
                        />
                        <View className="flex-1 gap-0.5">
                          <Text className="font-bold text-foreground">
                            {invite.groupName}
                          </Text>
                          <Text className="text-xs text-muted">
                            {isAr
                              ? `دعوة من ${invite.inviter.displayName}`
                              : `Invited by ${invite.inviter.displayName}`}
                          </Text>
                        </View>
                      </View>
                      <View className="flex-row gap-2">
                        <View className="flex-1">
                          <PrimaryButton
                            title={isAr ? "قبول" : "Accept"}
                            compact
                            loading={busyInviteId === invite.id}
                            disabled={busyInviteId === invite.id}
                            onPress={() =>
                              void handleRespondInvite(invite.id, "accepted")
                            }
                          />
                        </View>
                        <View className="flex-1">
                          <SecondaryButton
                            title={isAr ? "رفض" : "Decline"}
                            compact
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
                groups.map((group) => (
                  <Link
                    key={group.id}
                    href={`/group/${group.id}` as never}
                    className="mb-3"
                  >
                    <Card variant="elevated" className="w-full p-4">
                      <View className="flex-row items-center gap-3">
                        <Avatar
                          initials={shortInitials(group.id, group.name)}
                          color={colors.primary}
                          size={48}
                        />
                        <View className="flex-1 gap-0.5">
                          <Text className="text-base font-bold text-foreground">
                            {group.name}
                          </Text>
                          <Text className="text-xs leading-4 text-muted">
                            {group.description ||
                              (isAr
                                ? `المنطقة الزمنية: ${group.timezone}`
                                : `Timezone: ${group.timezone}`)}
                          </Text>
                        </View>
                        <View className="items-end gap-1.5">
                          <Pill label={isAr ? "خاصة" : "Private"} tone="primary" />
                          <Ionicons
                            name={isRTL ? "chevron-back" : "chevron-forward"}
                            size={16}
                            color={colors.muted}
                          />
                        </View>
                      </View>
                    </Card>
                  </Link>
                ))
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

      {/* Create Group Modal */}
      <Modal
        visible={showCreate}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCreate(false)}
      >
        <View
          style={{ direction: isRTL ? "rtl" : "ltr" }}
          className="flex-1 justify-end bg-black/45"
        >
          <View className="gap-5 rounded-t-[32px] border-t border-border bg-background p-6 pb-8">
            <View className="flex-row items-center justify-between gap-3">
              <Text className="text-[26px] font-bold leading-[34px] tracking-[-0.4px] text-foreground">
                {isAr ? "إنشاء مجموعة" : "Create a group"}
              </Text>
              <SecondaryButton
                title={isAr ? "إغلاق" : "Close"}
                compact
                onPress={() => setShowCreate(false)}
              />
            </View>
            <InputField
              label={isAr ? "اسم المجموعة" : "Group name"}
              value={name}
              onChangeText={setName}
              placeholder={isAr ? "مثال: ورد الفجر" : "e.g. Morning pages"}
            />
            <InputField
              label={isAr ? "وصف مختصر (اختياري)" : "Description (optional)"}
              value={description}
              onChangeText={setDescription}
              placeholder={
                isAr
                  ? "ملاحظة قصيرة عن وتيرة القراءة"
                  : "A short note about your reading rhythm"
              }
            />
            <Text className="text-xs leading-5 text-muted">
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
          </View>
        </View>
      </Modal>
    </AppScreen>
  );
}
