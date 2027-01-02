import { Ionicons } from "@expo/vector-icons";
import { router, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { AuthGuard } from "@/components/auth-guard";
import {
  AppModal,
  Avatar,
  Badge,
  Card,
  ConfirmDialog,
  Divider,
  FeedbackBanner,
  IconButton,
  ListItem,
  PrimaryButton,
  Screen,
  SecondaryButton,
  SectionHeader,
  Skeleton,
  TextInputField,
  TimezonePickerModal,
} from "@/components/ui";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import {
  WIRD_UNIT_LIMITS,
  formatServerDate,
  formatWirdPlanLabel,
  shortInitials,
} from "@/lib/format";
import { useLocalization } from "@/lib/localization-provider";
import {
  cancelGroupInvitation,
  inviteFriendToGroup,
  leaveGroup,
  listFriendships,
  listMyGroupInvitations,
  removeGroupMember,
  updateGroupDetails,
} from "@/services/supabase/social";
import {
  createGroupWirdPlan,
  getGroupSummary,
  recordWirdCompletion,
  undoWirdCompletion,
} from "@/services/supabase/wird";
import { radii, sizing, spacing, typography } from "@/theme";
import type {
  Friendship,
  GroupInvitation,
  GroupMemberSummary,
  GroupSummary,
  WirdUnitType,
} from "@/types/domain";

const UNIT_OPTIONS: { value: WirdUnitType; labelAr: string; labelEn: string }[] = [
  { value: "pages", labelAr: "صفحات", labelEn: "Pages" },
  { value: "juz", labelAr: "أجزاء", labelEn: "Juz" },
  { value: "surah", labelAr: "سور", labelEn: "Surah" },
  { value: "ayahs", labelAr: "آيات", labelEn: "Ayahs" },
];

export default function GroupDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const { language, isRTL } = useLocalization();
  const isAr = language === "ar";
  const colors = useColors();
  const userId = session?.user?.id ?? "";
  const textAlign = isRTL ? "right" : "left";
  const writingDirection = isRTL ? "rtl" : "ltr";

  const [summary, setSummary] = useState<GroupSummary | null>(null);
  const [friends, setFriends] = useState<Friendship[]>([]);
  const [pendingInvites, setPendingInvites] = useState<GroupInvitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Plan modal state
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [planUnit, setPlanUnit] = useState<WirdUnitType>("pages");
  const [planAmount, setPlanAmount] = useState("2");
  const [planStartRef, setPlanStartRef] = useState("");
  const [planDate, setPlanDate] = useState("");
  const [planError, setPlanError] = useState<string | null>(null);

  // Invite modal state
  const [showInviteModal, setShowInviteModal] = useState(false);

  // Edit group modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editTimezone, setEditTimezone] = useState("UTC");
  const [showTimezonePicker, setShowTimezonePicker] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Confirmation dialogs (cross-platform including web)
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState<GroupMemberSummary | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setError(null);
    const [summaryRes, friendsRes, invitesRes] = await Promise.all([
      getGroupSummary(id),
      userId ? listFriendships(userId) : Promise.resolve({ data: [], error: null }),
      listMyGroupInvitations(),
    ]);
    if (summaryRes.error || !summaryRes.data) {
      setError(
        summaryRes.error ??
          (isAr ? "تعذّر تحميل بيانات المجموعة." : "Could not load group details."),
      );
      setSummary(null);
      setLoading(false);
      return;
    }
    setSummary(summaryRes.data);
    if (!friendsRes.error && friendsRes.data) {
      setFriends(friendsRes.data.filter((f) => f.status === "accepted"));
    }
    if (!invitesRes.error && invitesRes.data) {
      setPendingInvites(
        invitesRes.data.filter((inv) => inv.groupId === id && inv.status === "pending"),
      );
    }
    setLoading(false);
  }, [id, isAr, userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const group = summary?.group ?? null;
  const activePlan = summary?.activePlan ?? null;
  const upcomingPlan = summary?.upcomingPlan ?? null;
  const members = useMemo(() => summary?.members ?? [], [summary]);
  const recentCompletions = useMemo(() => summary?.recentCompletions ?? [], [summary]);
  const isOwner = Boolean(group && group.creatorId === userId);
  const myMember = useMemo(
    () => members.find((m) => m.userId === userId) ?? null,
    [members, userId],
  );
  const completedToday = myMember?.completedToday ?? false;

  const invitableFriends = useMemo(() => {
    const memberIds = new Set(members.map((m) => m.userId));
    return friends.filter((f) => f.peer && !memberIds.has(f.peer.id));
  }, [friends, members]);

  const inviteByUserId = useMemo(() => {
    const map = new Map<string, GroupInvitation>();
    for (const inv of pendingInvites) {
      map.set(inv.invitee.id, inv);
    }
    return map;
  }, [pendingInvites]);

  const handleComplete = async () => {
    if (!id || submitting || completedToday || !activePlan) return;
    setSubmitting(true);
    setError(null);
    setFeedback(null);
    const result = await recordWirdCompletion(id);
    setSubmitting(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setFeedback(
      isAr ? "تم تسجيل وِردك لليوم." : "Your wird for today has been recorded.",
    );
    await load();
  };

  const handleUndo = async () => {
    if (!id || submitting || !completedToday) return;
    setSubmitting(true);
    setError(null);
    setFeedback(null);
    const result = await undoWirdCompletion(id);
    setSubmitting(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setFeedback(
      isAr ? "تم التراجع عن إتمام اليوم." : "Today's completion was undone.",
    );
    await load();
  };

  const openPlanModal = () => {
    const source = activePlan ?? upcomingPlan;
    setPlanUnit(source?.unitType ?? "pages");
    setPlanAmount(String(source?.targetAmount ?? 2));
    setPlanStartRef(source?.startReference ?? "");
    setPlanDate(summary?.serverToday ?? "");
    setPlanError(null);
    setShowPlanModal(true);
  };

  const handleSavePlan = async () => {
    if (!id) return;
    const parsed = Number.parseInt(planAmount.trim(), 10);
    const max = WIRD_UNIT_LIMITS[planUnit];
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > max) {
      setPlanError(
        isAr
          ? `أدخل رقمًا صحيحًا بين 1 و ${max}.`
          : `Enter a whole number between 1 and ${max}.`,
      );
      return;
    }
    const cleanDate = planDate.trim();
    if (cleanDate && !/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
      setPlanError(
        isAr
          ? "صيغة التاريخ يجب أن تكون YYYY-MM-DD."
          : "Date must use YYYY-MM-DD format.",
      );
      return;
    }
    setBusyKey("plan");
    setPlanError(null);
    const result = await createGroupWirdPlan({
      groupId: id,
      unitType: planUnit,
      targetAmount: parsed,
      startReference: planStartRef.trim() || undefined,
      effectiveDate: cleanDate || undefined,
    });
    setBusyKey(null);
    if (result.error) {
      setPlanError(result.error);
      return;
    }
    setShowPlanModal(false);
    setFeedback(isAr ? "تم حفظ خطة الوِرد الجديدة." : "New wird plan saved.");
    await load();
  };

  const openEditModal = () => {
    if (!group) return;
    setEditName(group.name);
    setEditDescription(group.description ?? "");
    setEditTimezone(group.timezone);
    setEditError(null);
    setShowEditModal(true);
  };

  const handleSaveGroup = async () => {
    if (!id) return;
    if (editName.trim().length < 2) {
      setEditError(
        isAr
          ? "يجب أن يكون اسم المجموعة حرفين على الأقل."
          : "Group name must be at least 2 characters.",
      );
      return;
    }
    setBusyKey("edit");
    setEditError(null);
    const result = await updateGroupDetails({
      groupId: id,
      name: editName.trim(),
      description: editDescription.trim() || undefined,
      timezone: editTimezone,
    });
    setBusyKey(null);
    if (result.error) {
      setEditError(result.error);
      return;
    }
    setShowEditModal(false);
    setFeedback(isAr ? "تم تحديث بيانات المجموعة." : "Group details updated.");
    await load();
  };

  const handleInviteFriend = async (inviteeId: string, name: string) => {
    if (!id) return;
    setBusyKey(`invite:${inviteeId}`);
    setError(null);
    setFeedback(null);
    const result = await inviteFriendToGroup(id, inviteeId);
    setBusyKey(null);
    if (result.error) {
      setError(result.error);
      return;
    }
    setFeedback(
      isAr ? `تم إرسال دعوة إلى ${name}.` : `Invitation sent to ${name}.`,
    );
    await load();
  };

  const handleCancelInvite = async (invitationId: string) => {
    setBusyKey(`cancel:${invitationId}`);
    setError(null);
    const result = await cancelGroupInvitation(invitationId);
    setBusyKey(null);
    if (result.error) {
      setError(result.error);
      return;
    }
    setFeedback(isAr ? "تم إلغاء الدعوة." : "Invitation cancelled.");
    await load();
  };

  const handleRemoveMember = async () => {
    if (!id || !memberToRemove) return;
    setBusyKey(`remove:${memberToRemove.userId}`);
    setError(null);
    const result = await removeGroupMember(id, memberToRemove.userId);
    setBusyKey(null);
    setMemberToRemove(null);
    if (result.error) {
      setError(result.error);
      return;
    }
    setFeedback(
      isAr ? "تمت إزالة العضو من المجموعة." : "Member removed from the group.",
    );
    await load();
  };

  const handleLeave = async () => {
    if (!id) return;
    setBusyKey("leave");
    setError(null);
    const result = await leaveGroup(id);
    setBusyKey(null);
    setConfirmLeave(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    router.replace("/(tabs)/groups" as never);
  };

  return (
    <AuthGuard>
      <Screen>
        <Stack.Screen options={{ title: group?.name ?? "Group" }} />
        <View style={{ gap: spacing.xxl }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: spacing.md,
            }}
          >
            <IconButton
              icon={isRTL ? "arrow-forward" : "arrow-back"}
              accessibilityLabel={isAr ? "رجوع" : "Back"}
              onPress={() => router.back()}
            />
            <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
              <Badge label={isAr ? "مجموعة خاصة" : "Private group"} tone="primary" />
              {isOwner ? (
                <IconButton
                  icon="create-outline"
                  accessibilityLabel={isAr ? "تعديل المجموعة" : "Edit group"}
                  onPress={openEditModal}
                />
              ) : null}
            </View>
          </View>

          {loading ? (
            <View style={{ gap: spacing.xl }}>
              <View style={{ alignItems: "center", gap: spacing.md }}>
                <Skeleton height={80} width={80} borderRadius={40} />
                <Skeleton height={24} width="55%" />
                <Skeleton height={14} width="40%" />
              </View>
              <Skeleton height={120} borderRadius={sizing.cardRadius} />
              <Skeleton height={140} borderRadius={sizing.cardRadius} />
            </View>
          ) : !group ? (
            <FeedbackBanner
              tone="error"
              message={
                error ??
                (isAr
                  ? "لم يُعثر على هذه المجموعة أو لا تملك صلاحية عرضها."
                  : "This group could not be found or you are not a member.")
              }
              actionLabel={isAr ? "العودة للمجموعات" : "Back to groups"}
              onAction={() => router.replace("/(tabs)/groups" as never)}
            />
          ) : (
            <>
              <View style={{ alignItems: "center", gap: spacing.sm + 2 }}>
                <Avatar
                  initials={shortInitials(group.id, group.name)}
                  tone="primary"
                  size={80}
                />
                <Text
                  style={[
                    typography.display,
                    { color: colors.textPrimary, textAlign: "center" },
                  ]}
                >
                  {group.name}
                </Text>
                {group.description ? (
                  <Text
                    style={[
                      typography.body,
                      {
                        maxWidth: 340,
                        textAlign: "center",
                        color: colors.textSecondary,
                      },
                    ]}
                  >
                    {group.description}
                  </Text>
                ) : null}
                <Text style={[typography.caption, { color: colors.primaryText, fontWeight: "600" }]}>
                  {formatServerDate(summary!.serverToday, language)} · {group.timezone}
                </Text>
              </View>

              {feedback ? <FeedbackBanner message={feedback} tone="success" /> : null}

              {error ? (
                <FeedbackBanner
                  message={error}
                  tone="error"
                  actionLabel={isAr ? "إعادة المحاولة" : "Retry"}
                  onAction={() => void load()}
                />
              ) : null}

              <Card variant="elevated" style={{ gap: spacing.lg }}>
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                    <View
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: radii.control,
                        backgroundColor: colors.warningSoft,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Ionicons name="flame" size={22} color={colors.brass} />
                    </View>
                    <View>
                      <Text style={[typography.caption, { color: colors.textSecondary, textAlign, writingDirection }]}>
                        {isAr ? "سلسلتك في المجموعة" : "Your streak in this group"}
                      </Text>
                      <Text style={[typography.screenTitle, { color: colors.textPrimary, textAlign, writingDirection }]}>
                        {isAr
                          ? `${myMember?.currentStreak ?? 0} يوم`
                          : `${myMember?.currentStreak ?? 0} ${
                              (myMember?.currentStreak ?? 0) === 1 ? "day" : "days"
                            }`}
                      </Text>
                    </View>
                  </View>
                  <Badge
                    label={
                      isAr
                        ? `الأفضل ${myMember?.longestStreak ?? 0}ي`
                        : `Best ${myMember?.longestStreak ?? 0}d`
                    }
                    tone="warning"
                  />
                </View>

                <Divider />

                <View style={{ gap: spacing.sm + 2 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm }}>
                    <Text style={[typography.label, { color: colors.textSecondary }]}>
                      {isAr ? "خطة الوِرد النشطة" : "Active wird plan"}
                    </Text>
                    <Text style={[typography.label, { color: colors.textPrimary }]}>
                      {activePlan
                        ? `${formatWirdPlanLabel(activePlan, isAr)}${
                            activePlan.startReference
                              ? ` · ${activePlan.startReference}`
                              : ""
                          }`
                        : isAr
                          ? "لم تُحدّد بعد"
                          : "Not set yet"}
                    </Text>
                  </View>
                  {upcomingPlan ? (
                    <Text style={[typography.caption, { color: colors.primaryText, textAlign, writingDirection }]}>
                      {isAr
                        ? `خطة مجدولة: ${formatWirdPlanLabel(upcomingPlan, true)} بدءًا من ${upcomingPlan.effectiveDate}`
                        : `Scheduled: ${formatWirdPlanLabel(upcomingPlan, false)} starting ${upcomingPlan.effectiveDate}`}
                    </Text>
                  ) : null}
                  {isOwner ? (
                    <View style={{ paddingTop: spacing.xs }}>
                      <SecondaryButton
                        title={
                          activePlan
                            ? isAr
                              ? "تحديث خطة الوِرد"
                              : "Schedule / update plan"
                            : isAr
                              ? "تحديد خطة الوِرد"
                              : "Set wird plan"
                        }
                        onPress={openPlanModal}
                      />
                    </View>
                  ) : null}
                </View>
              </Card>

              <Card style={{ gap: spacing.lg }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                  <View
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: radii.control,
                      backgroundColor: colors.primarySoft,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Ionicons
                      name="book-outline"
                      size={22}
                      color={colors.primaryText}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[typography.cardTitle, { color: colors.textPrimary, textAlign, writingDirection }]}>
                      {isAr ? "إتمام اليوم" : "Today's completion"}
                    </Text>
                    <Text style={[typography.caption, { color: colors.textSecondary, textAlign, writingDirection }]}>
                      {isAr
                        ? `تاريخ المجموعة اليوم: ${summary!.serverToday}`
                        : `Group date today: ${summary!.serverToday}`}
                    </Text>
                  </View>
                  <Badge
                    label={
                      !activePlan
                        ? isAr
                          ? "بانتظار الخطة"
                          : "No plan"
                        : completedToday
                          ? isAr
                            ? "مكتمل"
                            : "Completed"
                          : isAr
                            ? "قيد الانتظار"
                            : "Pending"
                    }
                    tone={completedToday ? "success" : "neutral"}
                  />
                </View>

                {!activePlan ? (
                  <Text style={[typography.caption, { color: colors.textSecondary, textAlign, writingDirection }]}>
                    {isAr
                      ? "يشترط وجود خطة ورد نشطة لليوم قبل تسجيل الإتمام."
                      : "An active wird plan for today is required before recording completion."}
                  </Text>
                ) : null}

                <View style={{ gap: spacing.md }}>
                  <PrimaryButton
                    title={
                      completedToday
                        ? isAr
                          ? "تم إتمام وِرد اليوم"
                          : "Completed today"
                        : submitting
                          ? isAr
                            ? "جارٍ التسجيل…"
                            : "Recording…"
                          : isAr
                            ? "أتممت وِردي اليوم"
                            : "I completed my wird"
                    }
                    icon={
                      completedToday
                        ? "checkmark-circle"
                        : "checkmark-circle-outline"
                    }
                    loading={submitting}
                    disabled={completedToday || !activePlan}
                    onPress={() => void handleComplete()}
                  />
                  {completedToday ? (
                    <SecondaryButton
                      title={isAr ? "تراجع عن الإتمام" : "Undo completion"}
                      disabled={submitting}
                      onPress={() => void handleUndo()}
                    />
                  ) : null}
                  <SecondaryButton
                    title={isAr ? "فتح المصحف للقراءة" : "Open Quran reader"}
                    onPress={() => router.push("/quran" as never)}
                  />
                </View>
              </Card>

              <View>
                <SectionHeader
                  title={
                    isAr
                      ? `الأعضاء (${members.length})`
                      : `Members (${members.length})`
                  }
                  actionLabel={isOwner ? (isAr ? "دعوة صديق" : "Invite friend") : undefined}
                  onAction={isOwner ? () => setShowInviteModal(true) : undefined}
                />
                <Card padded={false}>
                  {members.map((member, idx) => (
                    <ListItem
                      key={member.userId}
                      divider={idx > 0}
                      title={
                        member.userId === userId
                          ? isAr
                            ? `${member.displayName} (أنت)`
                            : `${member.displayName} (You)`
                          : member.displayName
                      }
                      subtitle={`@${member.username} · ${
                        isAr
                          ? `السلسلة ${member.currentStreak} (الأفضل ${member.longestStreak})`
                          : `Streak ${member.currentStreak} (best ${member.longestStreak})`
                      }`}
                      leading={
                        <Avatar
                          initials={shortInitials(member.userId, member.displayName)}
                          tone={member.role === "owner" ? "primary" : "sage"}
                          size={42}
                          imageUrl={member.avatarUrl}
                        />
                      }
                      trailing={
                        <View style={{ alignItems: isRTL ? "flex-start" : "flex-end", gap: spacing.xs }}>
                          <View style={{ flexDirection: "row", gap: spacing.xs }}>
                            {member.role === "owner" ? (
                              <Badge label={isAr ? "المالك" : "Owner"} tone="primary" />
                            ) : null}
                            <Badge
                              label={
                                member.completedToday
                                  ? isAr
                                    ? "أتمّ"
                                    : "Done"
                                  : isAr
                                    ? "لم يُتمّ"
                                    : "Pending"
                              }
                              tone={member.completedToday ? "success" : "neutral"}
                            />
                          </View>
                          {isOwner && member.userId !== userId ? (
                            <Pressable
                              accessibilityRole="button"
                              hitSlop={6}
                              onPress={() => setMemberToRemove(member)}
                            >
                              <Text style={[typography.badge, { color: colors.error }]}>
                                {isAr ? "إزالة" : "Remove"}
                              </Text>
                            </Pressable>
                          ) : null}
                        </View>
                      }
                    />
                  ))}
                </Card>
              </View>

              <View>
                <SectionHeader
                  title={isAr ? "أحدث الإتمامات" : "Recent completions"}
                />
                {recentCompletions.length > 0 ? (
                  <Card padded={false}>
                    {recentCompletions.map((item, idx) => (
                      <ListItem
                        key={item.id}
                        divider={idx > 0}
                        title={
                          item.userId === userId
                            ? isAr
                              ? "أنت"
                              : "You"
                            : item.displayName
                        }
                        subtitle={item.wirdDate}
                        leading={
                          <Avatar
                            initials={shortInitials(item.userId, item.displayName)}
                            tone="primary"
                            size={36}
                            imageUrl={item.avatarUrl}
                          />
                        }
                        trailing={
                          <Ionicons
                            name="checkmark-circle"
                            size={20}
                            color={colors.success}
                          />
                        }
                      />
                    ))}
                  </Card>
                ) : (
                  <Text style={[typography.body, { color: colors.textSecondary, textAlign, writingDirection }]}>
                    {isAr
                      ? "لا توجد إتمامات مسجّلة في هذه المجموعة بعد."
                      : "No completions recorded for this group yet."}
                  </Text>
                )}
              </View>

              <SecondaryButton
                tone="danger"
                title={
                  isOwner && members.length === 1
                    ? isAr
                      ? "حذف المجموعة والمغادرة"
                      : "Delete group"
                    : isAr
                      ? "مغادرة المجموعة"
                      : "Leave group"
                }
                onPress={() => setConfirmLeave(true)}
              />
            </>
          )}
        </View>

        <AppModal
          visible={showPlanModal}
          onClose={() => setShowPlanModal(false)}
          presentation="sheet"
          title={isAr ? "تحديد خطة الوِرد" : "Set wird plan"}
        >
          <View style={{ gap: spacing.sm }}>
            <Text style={[typography.label, { color: colors.textPrimary, textAlign, writingDirection }]}>
              {isAr ? "الوحدة" : "Unit"}
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
              {UNIT_OPTIONS.map((opt) => {
                const selected = planUnit === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => setPlanUnit(opt.value)}
                    style={({ pressed }) => ({
                      minHeight: 44,
                      justifyContent: "center",
                      borderRadius: sizing.controlRadius,
                      paddingHorizontal: spacing.lg,
                      backgroundColor: selected ? colors.primary : colors.surface,
                      borderWidth: 1,
                      borderColor: selected ? colors.primary : colors.border,
                      opacity: pressed ? 0.82 : 1,
                    })}
                  >
                    <Text
                      style={[
                        typography.label,
                        { color: selected ? colors.onPrimary : colors.textPrimary },
                      ]}
                    >
                      {isAr ? opt.labelAr : opt.labelEn}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <TextInputField
            label={
              isAr
                ? `المقدار اليومي (1–${WIRD_UNIT_LIMITS[planUnit]})`
                : `Daily target (1–${WIRD_UNIT_LIMITS[planUnit]})`
            }
            value={planAmount}
            onChangeText={setPlanAmount}
            keyboardType="number-pad"
            placeholder="2"
          />
          <TextInputField
            label={isAr ? "مرجع البداية (اختياري)" : "Start reference (optional)"}
            value={planStartRef}
            onChangeText={setPlanStartRef}
            placeholder={isAr ? "مثال: صفحة 1 أو البقرة 1" : "e.g. Page 1"}
          />
          <TextInputField
            label={
              isAr
                ? "تاريخ البدء بتوقيت المجموعة (YYYY-MM-DD)"
                : "Effective date in group timezone (YYYY-MM-DD)"
            }
            value={planDate}
            onChangeText={setPlanDate}
            placeholder={summary?.serverToday ?? "2026-12-29"}
          />

          {planError ? <FeedbackBanner message={planError} tone="error" /> : null}

          <PrimaryButton
            title={isAr ? "حفظ الخطة" : "Save plan"}
            loading={busyKey === "plan"}
            onPress={() => void handleSavePlan()}
          />
        </AppModal>

        <AppModal
          visible={showInviteModal}
          onClose={() => setShowInviteModal(false)}
          presentation="sheet"
          title={isAr ? "دعوة الأصدقاء" : "Invite friends"}
          maxHeight="78%"
        >
          <ScrollView contentContainerStyle={{ gap: spacing.md }}>
            {invitableFriends.length === 0 ? (
              <Text
                style={[
                  typography.body,
                  { paddingVertical: spacing.xxl, textAlign: "center", color: colors.textSecondary },
                ]}
              >
                {isAr
                  ? "لا يوجد أصدقاء متاحون للدعوة حاليًا. يمكنك إضافة أصدقاء أولًا."
                  : "No accepted friends left to invite right now."}
              </Text>
            ) : (
              invitableFriends.map((friend) => {
                const peer = friend.peer!;
                const existingInvite = inviteByUserId.get(peer.id);
                return (
                  <Card key={friend.id} style={{ gap: spacing.md }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                      <Avatar
                        initials={shortInitials(peer.id, peer.displayName)}
                        tone="primary"
                        size={40}
                        imageUrl={peer.avatarUrl}
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={[typography.bodyStrong, { color: colors.textPrimary, textAlign, writingDirection }]}>
                          {peer.displayName}
                        </Text>
                        <Text style={[typography.caption, { color: colors.textSecondary, textAlign, writingDirection }]}>
                          @{peer.username}
                        </Text>
                      </View>
                    </View>
                    {existingInvite ? (
                      <SecondaryButton
                        title={isAr ? "إلغاء الدعوة" : "Cancel"}
                        loading={busyKey === `cancel:${existingInvite.id}`}
                        onPress={() => void handleCancelInvite(existingInvite.id)}
                      />
                    ) : (
                      <PrimaryButton
                        title={isAr ? "دعوة" : "Invite"}
                        loading={busyKey === `invite:${peer.id}`}
                        onPress={() => void handleInviteFriend(peer.id, peer.displayName)}
                      />
                    )}
                  </Card>
                );
              })
            )}
          </ScrollView>
        </AppModal>

        <AppModal
          visible={showEditModal}
          onClose={() => setShowEditModal(false)}
          presentation="sheet"
          title={isAr ? "تعديل المجموعة" : "Edit group"}
        >
          <TextInputField
            label={isAr ? "اسم المجموعة" : "Group name"}
            value={editName}
            onChangeText={setEditName}
          />
          <TextInputField
            label={isAr ? "الوصف (اختياري)" : "Description (optional)"}
            value={editDescription}
            onChangeText={setEditDescription}
          />
          <View style={{ gap: spacing.sm }}>
            <Text style={[typography.label, { color: colors.textPrimary, textAlign, writingDirection }]}>
              {isAr ? "المنطقة الزمنية" : "Timezone"}
            </Text>
            <SecondaryButton
              title={editTimezone}
              icon="globe-outline"
              onPress={() => setShowTimezonePicker(true)}
            />
          </View>
          {editError ? <FeedbackBanner message={editError} tone="error" /> : null}
          <PrimaryButton
            title={isAr ? "حفظ التعديلات" : "Save changes"}
            loading={busyKey === "edit"}
            onPress={() => void handleSaveGroup()}
          />
        </AppModal>

        <TimezonePickerModal
          visible={showTimezonePicker}
          selectedTimezone={editTimezone}
          onSelect={setEditTimezone}
          onClose={() => setShowTimezonePicker(false)}
        />

        <ConfirmDialog
          visible={confirmLeave}
          title={
            isOwner && members.length === 1
              ? isAr
                ? "حذف المجموعة؟"
                : "Delete group?"
              : isAr
                ? "مغادرة المجموعة؟"
                : "Leave group?"
          }
          description={
            isOwner && members.length === 1
              ? isAr
                ? "بصفتك العضو الوحيد، سيؤدي ذلك إلى حذف المجموعة نهائيًا."
                : "As the only remaining member, leaving will permanently delete this group."
              : isOwner
                ? isAr
                  ? "بصفتك المالك، يرجى إزالة الأعضاء الآخرين قبل المغادرة."
                  : "As the owner, you will need to remove other members before leaving."
                : isAr
                  ? "هل تريد مغادرة هذه المجموعة؟"
                  : "Are you sure you want to leave this group?"
          }
          confirmLabel={isAr ? "تأكيد" : "Confirm"}
          destructive={isOwner && members.length === 1}
          loading={busyKey === "leave"}
          onCancel={() => setConfirmLeave(false)}
          onConfirm={() => void handleLeave()}
        />

        <ConfirmDialog
          visible={Boolean(memberToRemove)}
          title={isAr ? "إزالة العضو؟" : "Remove member?"}
          description={
            memberToRemove
              ? isAr
                ? `هل تريد إزالة ${memberToRemove.displayName} من المجموعة؟`
                : `Remove ${memberToRemove.displayName} from this group?`
              : ""
          }
          confirmLabel={isAr ? "إزالة" : "Remove"}
          destructive
          loading={Boolean(
            memberToRemove && busyKey === `remove:${memberToRemove.userId}`,
          )}
          onCancel={() => setMemberToRemove(null)}
          onConfirm={() => void handleRemoveMember()}
        />
      </Screen>
    </AuthGuard>
  );
}
