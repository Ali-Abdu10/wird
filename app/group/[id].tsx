import { Ionicons } from "@expo/vector-icons";
import { router, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";

import { AuthGuard } from "@/components/auth-guard";
import { AppScreen } from "@/components/ui/app-screen";
import { TimezonePickerModal } from "@/components/ui/timezone-picker-modal";
import {
  Avatar,
  Card,
  IconButton,
  InputField,
  Pill,
  PrimaryButton,
  SecondaryButton,
  SectionHeader,
  Skeleton,
} from "@/components/ui/wird-ui";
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
} from "@/services/supabase/wird";
import type {
  Friendship,
  GroupInvitation,
  GroupMemberSummary,
  GroupSummary,
  WirdUnitType,
} from "@/types/domain";

const UNIT_OPTIONS: Array<{ value: WirdUnitType; labelAr: string; labelEn: string }> = [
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
    setFeedback(
      isAr ? "تم حفظ خطة الوِرد الجديدة." : "New wird plan saved.",
    );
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
      <AppScreen>
        <Stack.Screen options={{ title: group?.name ?? "Group" }} />
        <View className="gap-6">
          <View className="flex-row items-center justify-between gap-3">
            <IconButton
              icon={isRTL ? "arrow-forward" : "arrow-back"}
              accessibilityLabel={isAr ? "رجوع" : "Back"}
              onPress={() => router.back()}
            />
            <View className="flex-row items-center gap-2">
              <Pill label={isAr ? "مجموعة خاصة" : "Private group"} tone="primary" />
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
            <View className="gap-5">
              <View className="items-center gap-3">
                <Skeleton height={80} width={80} borderRadius={40} />
                <Skeleton height={24} width="55%" />
                <Skeleton height={14} width="40%" />
              </View>
              <Skeleton height={120} borderRadius={24} />
              <Skeleton height={140} borderRadius={24} />
            </View>
          ) : !group ? (
            <Card className="gap-3 border-error/30 bg-error/10 p-5">
              <Text className="text-sm leading-5 text-error">
                {error ??
                  (isAr
                    ? "لم يُعثر على هذه المجموعة أو لا تملك صلاحية عرضها."
                    : "This group could not be found or you are not a member.")}
              </Text>
              <SecondaryButton
                title={isAr ? "العودة للمجموعات" : "Back to groups"}
                compact
                onPress={() => router.replace("/(tabs)/groups" as never)}
              />
            </Card>
          ) : (
            <>
              <View className="items-center gap-2.5">
                <Avatar
                  initials={shortInitials(group.id, group.name)}
                  color={colors.primary}
                  size={80}
                />
                <Text className="text-center text-[30px] font-bold leading-[38px] tracking-[-0.6px] text-foreground">
                  {group.name}
                </Text>
                {group.description ? (
                  <Text className="max-w-sm text-center text-sm leading-5 text-muted">
                    {group.description}
                  </Text>
                ) : null}
                <Text className="text-[11px] font-semibold tracking-[0.2px] text-accent">
                  {formatServerDate(summary!.serverToday, language)} · {group.timezone}
                </Text>
              </View>

              {feedback ? (
                <View className="flex-row items-center gap-2 rounded-2xl bg-success/10 p-3.5">
                  <Ionicons name="checkmark-circle" size={18} color={colors.success} />
                  <Text className="flex-1 text-sm font-bold text-success">
                    {feedback}
                  </Text>
                </View>
              ) : null}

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

              {/* Streak & Plan Card */}
              <Card variant="hero" className="gap-4">
                <View className="flex-row items-center justify-between gap-3">
                  <View className="flex-row items-center gap-3">
                    <View
                      style={{ backgroundColor: `${colors.accent}22` }}
                      className="h-12 w-12 items-center justify-center rounded-2xl"
                    >
                      <Ionicons name="flame" size={24} color={colors.accent} />
                    </View>
                    <View>
                      <Text className="text-sm text-muted">
                        {isAr ? "سلسلتك في المجموعة" : "Your streak in this group"}
                      </Text>
                      <Text className="text-[30px] font-bold leading-[38px] tracking-[-0.6px] text-foreground">
                        {isAr
                          ? `${myMember?.currentStreak ?? 0} يوم`
                          : `${myMember?.currentStreak ?? 0} ${
                              (myMember?.currentStreak ?? 0) === 1 ? "day" : "days"
                            }`}
                      </Text>
                    </View>
                  </View>
                  <Pill
                    label={
                      isAr
                        ? `الأفضل ${myMember?.longestStreak ?? 0}ي`
                        : `Best ${myMember?.longestStreak ?? 0}d`
                    }
                    tone="accent"
                  />
                </View>

                <View
                  style={{ borderTopWidth: 1, borderTopColor: colors.border }}
                  className="gap-2 pt-3"
                >
                  <View className="flex-row items-center justify-between gap-2">
                    <Text className="text-sm font-bold text-muted">
                      {isAr ? "خطة الوِرد النشطة" : "Active wird plan"}
                    </Text>
                    <Text className="text-sm font-bold text-foreground">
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
                    <Text className="text-xs text-primary">
                      {isAr
                        ? `خطة مجدولة: ${formatWirdPlanLabel(upcomingPlan, true)} بدءًا من ${upcomingPlan.effectiveDate}`
                        : `Scheduled: ${formatWirdPlanLabel(upcomingPlan, false)} starting ${upcomingPlan.effectiveDate}`}
                    </Text>
                  ) : null}
                  {isOwner ? (
                    <View className="pt-1">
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
                        compact
                        onPress={openPlanModal}
                      />
                    </View>
                  ) : null}
                </View>
              </Card>

              {/* Today's completion */}
              <Card variant="elevated" className="gap-4">
                <View className="flex-row items-center gap-3">
                  <View
                    style={{ backgroundColor: `${colors.primary}16` }}
                    className="h-11 w-11 items-center justify-center rounded-2xl"
                  >
                    <Ionicons
                      name="book-outline"
                      size={22}
                      color={colors.primary}
                    />
                  </View>
                  <View className="flex-1">
                    <Text className="font-bold text-foreground">
                      {isAr ? "إتمام اليوم" : "Today's completion"}
                    </Text>
                    <Text className="text-xs text-muted">
                      {isAr
                        ? `تاريخ المجموعة اليوم: ${summary!.serverToday}`
                        : `Group date today: ${summary!.serverToday}`}
                    </Text>
                  </View>
                  <Pill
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
                  <Text className="text-xs leading-5 text-muted">
                    {isAr
                      ? "يشترط وجود خطة ورد نشطة لليوم قبل تسجيل الإتمام."
                      : "An active wird plan for today is required before recording completion."}
                  </Text>
                ) : null}

                <View className="gap-2.5">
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
                  <SecondaryButton
                    title={isAr ? "فتح المصحف للقراءة" : "Open Quran reader"}
                    compact
                    onPress={() => router.push("/quran" as never)}
                  />
                </View>
              </Card>

              {/* Members Roster */}
              <View>
                <View className="mb-3 flex-row items-center justify-between">
                  <Text className="text-lg font-bold text-foreground">
                    {isAr
                      ? `الأعضاء (${members.length})`
                      : `Members (${members.length})`}
                  </Text>
                  {isOwner ? (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setShowInviteModal(true)}
                    >
                      <Text className="text-sm font-bold text-primary">
                        {isAr ? "دعوة صديق" : "Invite friend"}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
                <Card className="p-2">
                  {members.map((member, idx) => (
                    <View
                      key={member.userId}
                      style={
                        idx > 0
                          ? { borderTopWidth: 1, borderTopColor: colors.border }
                          : undefined
                      }
                      className="flex-row items-center gap-3 px-3 py-3"
                    >
                      <Avatar
                        initials={shortInitials(member.userId, member.displayName)}
                        color={
                          member.role === "owner" ? colors.primary : colors.accent
                        }
                        size={42}
                        imageUrl={member.avatarUrl}
                      />
                      <View className="flex-1 gap-0.5">
                        <View className="flex-row items-center gap-2">
                          <Text className="font-bold text-foreground">
                            {member.userId === userId
                              ? isAr
                                ? `${member.displayName} (أنت)`
                                : `${member.displayName} (You)`
                              : member.displayName}
                          </Text>
                          {member.role === "owner" ? (
                            <Pill label={isAr ? "المالك" : "Owner"} tone="primary" />
                          ) : null}
                        </View>
                        <Text className="text-xs text-muted">
                          @{member.username} ·{" "}
                          {isAr
                            ? `السلسلة ${member.currentStreak} (الأفضل ${member.longestStreak})`
                            : `Streak ${member.currentStreak} (best ${member.longestStreak})`}
                        </Text>
                      </View>
                      <View className="items-end gap-1.5">
                        <Pill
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
                        {isOwner && member.userId !== userId ? (
                          <Pressable
                            accessibilityRole="button"
                            onPress={() => setMemberToRemove(member)}
                          >
                            <Text className="text-xs font-bold text-error">
                              {isAr ? "إزالة" : "Remove"}
                            </Text>
                          </Pressable>
                        ) : null}
                      </View>
                    </View>
                  ))}
                </Card>
              </View>

              {/* Recent Completions */}
              <View>
                <SectionHeader
                  title={isAr ? "أحدث الإتمامات" : "Recent completions"}
                />
                {recentCompletions.length > 0 ? (
                  <Card className="p-2">
                    {recentCompletions.map((item, idx) => (
                      <View
                        key={item.id}
                        style={
                          idx > 0
                            ? { borderTopWidth: 1, borderTopColor: colors.border }
                            : undefined
                        }
                        className="flex-row items-center gap-3 px-3 py-3"
                      >
                        <Avatar
                          initials={shortInitials(item.userId, item.displayName)}
                          color={colors.primary}
                          size={36}
                          imageUrl={item.avatarUrl}
                        />
                        <View className="flex-1">
                          <Text className="font-bold text-foreground">
                            {item.userId === userId
                              ? isAr
                                ? "أنت"
                                : "You"
                              : item.displayName}
                          </Text>
                          <Text className="text-xs text-muted">
                            {item.wirdDate}
                          </Text>
                        </View>
                        <Ionicons
                          name="checkmark-circle"
                          size={20}
                          color={colors.success}
                        />
                      </View>
                    ))}
                  </Card>
                ) : (
                  <Text className="text-sm text-muted">
                    {isAr
                      ? "لا توجد إتمامات مسجّلة في هذه المجموعة بعد."
                      : "No completions recorded for this group yet."}
                  </Text>
                )}
              </View>

              {/* Leave Group */}
              <SecondaryButton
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

        {/* Set / Schedule Plan Modal */}
        <Modal
          visible={showPlanModal}
          transparent
          animationType="slide"
          onRequestClose={() => setShowPlanModal(false)}
        >
          <View
            style={{ direction: isRTL ? "rtl" : "ltr" }}
            className="flex-1 justify-end bg-black/45"
          >
            <View className="gap-4 rounded-t-[32px] border-t border-border bg-background p-6 pb-8">
              <View className="flex-row items-center justify-between gap-3">
                <Text className="text-[26px] font-bold leading-[34px] tracking-[-0.4px] text-foreground">
                  {isAr ? "تحديد خطة الوِرد" : "Set wird plan"}
                </Text>
                <SecondaryButton
                  title={isAr ? "إغلاق" : "Close"}
                  compact
                  onPress={() => setShowPlanModal(false)}
                />
              </View>

              <View className="gap-2">
                <Text className="text-sm font-bold text-foreground">
                  {isAr ? "الوحدة" : "Unit"}
                </Text>
                <View className="flex-row flex-wrap gap-2">
                  {UNIT_OPTIONS.map((opt) => {
                    const selected = planUnit === opt.value;
                    return (
                      <Pressable
                        key={opt.value}
                        onPress={() => setPlanUnit(opt.value)}
                        style={{
                          backgroundColor: selected
                            ? colors.primary
                            : colors.surface,
                          borderColor: selected ? colors.primary : colors.border,
                          borderWidth: 1,
                        }}
                        className="rounded-xl px-4 py-2.5"
                      >
                        <Text
                          style={{
                            color: selected
                              ? colors.background
                              : colors.foreground,
                          }}
                          className="text-sm font-bold"
                        >
                          {isAr ? opt.labelAr : opt.labelEn}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <InputField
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
              <InputField
                label={
                  isAr
                    ? "مرجع البداية (اختياري)"
                    : "Start reference (optional)"
                }
                value={planStartRef}
                onChangeText={setPlanStartRef}
                placeholder={isAr ? "مثال: صفحة 1 أو البقرة 1" : "e.g. Page 1"}
              />
              <InputField
                label={
                  isAr
                    ? "تاريخ البدء بتوقيت المجموعة (YYYY-MM-DD)"
                    : "Effective date in group timezone (YYYY-MM-DD)"
                }
                value={planDate}
                onChangeText={setPlanDate}
                placeholder={summary?.serverToday ?? "2026-12-29"}
              />

              {planError ? (
                <Text className="rounded-2xl bg-error/10 p-3 text-sm text-error">
                  {planError}
                </Text>
              ) : null}

              <PrimaryButton
                title={isAr ? "حفظ الخطة" : "Save plan"}
                loading={busyKey === "plan"}
                onPress={() => void handleSavePlan()}
              />
            </View>
          </View>
        </Modal>

        {/* Invite Friends Modal */}
        <Modal
          visible={showInviteModal}
          transparent
          animationType="slide"
          onRequestClose={() => setShowInviteModal(false)}
        >
          <View
            style={{ direction: isRTL ? "rtl" : "ltr" }}
            className="flex-1 justify-end bg-black/45"
          >
            <View
              style={{ maxHeight: "75%" }}
              className="gap-4 rounded-t-[32px] border-t border-border bg-background p-6 pb-8"
            >
              <View className="flex-row items-center justify-between gap-3">
                <Text className="text-[26px] font-bold leading-[34px] tracking-[-0.4px] text-foreground">
                  {isAr ? "دعوة الأصدقاء" : "Invite friends"}
                </Text>
                <SecondaryButton
                  title={isAr ? "إغلاق" : "Close"}
                  compact
                  onPress={() => setShowInviteModal(false)}
                />
              </View>

              <ScrollView contentContainerClassName="gap-3">
                {invitableFriends.length === 0 ? (
                  <Text className="py-6 text-center text-sm text-muted">
                    {isAr
                      ? "لا يوجد أصدقاء متاحون للدعوة حاليًا. يمكنك إضافة أصدقاء أولًا."
                      : "No accepted friends left to invite right now."}
                  </Text>
                ) : (
                  invitableFriends.map((friend) => {
                    const peer = friend.peer!;
                    const existingInvite = inviteByUserId.get(peer.id);
                    return (
                      <Card key={friend.id} className="p-3.5">
                        <View className="flex-row items-center gap-3">
                          <Avatar
                            initials={shortInitials(peer.id, peer.displayName)}
                            color={colors.primary}
                            size={40}
                            imageUrl={peer.avatarUrl}
                          />
                          <View className="flex-1">
                            <Text className="font-bold text-foreground">
                              {peer.displayName}
                            </Text>
                            <Text className="text-xs text-muted">
                              @{peer.username}
                            </Text>
                          </View>
                          {existingInvite ? (
                            <SecondaryButton
                              title={isAr ? "إلغاء الدعوة" : "Cancel"}
                              compact
                              loading={busyKey === `cancel:${existingInvite.id}`}
                              onPress={() =>
                                void handleCancelInvite(existingInvite.id)
                              }
                            />
                          ) : (
                            <PrimaryButton
                              title={isAr ? "دعوة" : "Invite"}
                              compact
                              loading={busyKey === `invite:${peer.id}`}
                              onPress={() =>
                                void handleInviteFriend(peer.id, peer.displayName)
                              }
                            />
                          )}
                        </View>
                      </Card>
                    );
                  })
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* Edit Group Modal */}
        <Modal
          visible={showEditModal}
          transparent
          animationType="slide"
          onRequestClose={() => setShowEditModal(false)}
        >
          <View
            style={{ direction: isRTL ? "rtl" : "ltr" }}
            className="flex-1 justify-end bg-black/45"
          >
            <View className="gap-4 rounded-t-[32px] border-t border-border bg-background p-6 pb-8">
              <View className="flex-row items-center justify-between gap-3">
                <Text className="text-[26px] font-bold leading-[34px] tracking-[-0.4px] text-foreground">
                  {isAr ? "تعديل المجموعة" : "Edit group"}
                </Text>
                <SecondaryButton
                  title={isAr ? "إغلاق" : "Close"}
                  compact
                  onPress={() => setShowEditModal(false)}
                />
              </View>
              <InputField
                label={isAr ? "اسم المجموعة" : "Group name"}
                value={editName}
                onChangeText={setEditName}
              />
              <InputField
                label={isAr ? "الوصف (اختياري)" : "Description (optional)"}
                value={editDescription}
                onChangeText={setEditDescription}
              />
              <View className="gap-2">
                <Text className="text-sm font-bold text-foreground">
                  {isAr ? "المنطقة الزمنية" : "Timezone"}
                </Text>
                <SecondaryButton
                  title={editTimezone}
                  onPress={() => setShowTimezonePicker(true)}
                />
              </View>
              {editError ? (
                <Text className="rounded-2xl bg-error/10 p-3 text-sm text-error">
                  {editError}
                </Text>
              ) : null}
              <PrimaryButton
                title={isAr ? "حفظ التعديلات" : "Save changes"}
                loading={busyKey === "edit"}
                onPress={() => void handleSaveGroup()}
              />
            </View>
          </View>
        </Modal>

        <TimezonePickerModal
          visible={showTimezonePicker}
          selectedTimezone={editTimezone}
          onSelect={setEditTimezone}
          onClose={() => setShowTimezonePicker(false)}
        />

        {/* Confirm Leave Modal */}
        <Modal
          visible={confirmLeave}
          transparent
          animationType="fade"
          onRequestClose={() => setConfirmLeave(false)}
        >
          <View className="flex-1 items-center justify-center bg-black/50 p-6">
            <Card className="w-full max-w-sm gap-4 p-6">
              <Text className="text-[26px] font-bold leading-[34px] tracking-[-0.4px] text-foreground">
                {isOwner && members.length === 1
                  ? isAr
                    ? "حذف المجموعة؟"
                    : "Delete group?"
                  : isAr
                    ? "مغادرة المجموعة؟"
                    : "Leave group?"}
              </Text>
              <Text className="text-sm leading-5 text-muted">
                {isOwner && members.length === 1
                  ? isAr
                    ? "بصفتك العضو الوحيد، سيؤدي ذلك إلى حذف المجموعة نهائيًا."
                    : "As the only remaining member, leaving will permanently delete this group."
                  : isOwner
                    ? isAr
                      ? "بصفتك المالك، يرجى إزالة الأعضاء الآخرين قبل المغادرة."
                      : "As the owner, you will need to remove other members before leaving."
                    : isAr
                      ? "هل تريد مغادرة هذه المجموعة؟"
                      : "Are you sure you want to leave this group?"}
              </Text>
              <View className="flex-row gap-3">
                <View className="flex-1">
                  <SecondaryButton
                    title={isAr ? "إلغاء" : "Cancel"}
                    compact
                    onPress={() => setConfirmLeave(false)}
                  />
                </View>
                <View className="flex-1">
                  <PrimaryButton
                    title={isAr ? "تأكيد" : "Confirm"}
                    compact
                    loading={busyKey === "leave"}
                    onPress={() => void handleLeave()}
                  />
                </View>
              </View>
            </Card>
          </View>
        </Modal>

        {/* Confirm Remove Member Modal */}
        <Modal
          visible={Boolean(memberToRemove)}
          transparent
          animationType="fade"
          onRequestClose={() => setMemberToRemove(null)}
        >
          <View className="flex-1 items-center justify-center bg-black/50 p-6">
            <Card className="w-full max-w-sm gap-4 p-6">
              <Text className="text-[26px] font-bold leading-[34px] tracking-[-0.4px] text-foreground">
                {isAr ? "إزالة العضو؟" : "Remove member?"}
              </Text>
              <Text className="text-sm leading-5 text-muted">
                {memberToRemove
                  ? isAr
                    ? `هل تريد إزالة ${memberToRemove.displayName} من المجموعة؟`
                    : `Remove ${memberToRemove.displayName} from this group?`
                  : ""}
              </Text>
              <View className="flex-row gap-3">
                <View className="flex-1">
                  <SecondaryButton
                    title={isAr ? "إلغاء" : "Cancel"}
                    compact
                    onPress={() => setMemberToRemove(null)}
                  />
                </View>
                <View className="flex-1">
                  <PrimaryButton
                    title={isAr ? "إزالة" : "Remove"}
                    compact
                    loading={Boolean(
                      memberToRemove && busyKey === `remove:${memberToRemove.userId}`,
                    )}
                    onPress={() => void handleRemoveMember()}
                  />
                </View>
              </View>
            </Card>
          </View>
        </Modal>
      </AppScreen>
    </AuthGuard>
  );
}
