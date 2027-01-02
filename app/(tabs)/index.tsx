import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  Avatar,
  Badge,
  Card,
  Divider,
  EmptyState,
  FeedbackBanner,
  IconButton,
  ListItem,
  PrimaryButton,
  ProgressBar,
  Screen,
  SecondaryButton,
  SectionHeader,
  Skeleton,
} from "@/components/ui";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import {
  formatWirdPlanLabel,
  shortInitials,
  weekdayLabel,
} from "@/lib/format";
import { useLocalization } from "@/lib/localization-provider";
import { getMyDashboard, recordWirdCompletion, undoWirdCompletion } from "@/services/supabase/wird";
import { hasUnreadNotifications } from "@/services/supabase/notifications";
import { startSoloWird } from "@/services/supabase/solo";
import { radii, sizing, spacing, typography } from "@/theme";
import type { DashboardSummary } from "@/types/domain";

const logoIcon = require("@/assets/images/wird-logo-mark.png");
const SHOW_GREGORIAN_DATE_KEY = "wird.showGregorianDate";

function formatHeaderDates(date: Date, language: "ar" | "en") {
  const locale = language === "ar" ? "ar" : "en";
  let hijri = "";
  try {
    hijri = new Intl.DateTimeFormat(locale, {
      calendar: "islamic-umalqura",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  } catch {
    try {
      hijri = new Intl.DateTimeFormat(locale, {
        calendar: "islamic",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(date);
    } catch {
      hijri = "";
    }
  }

  // Intl may already append the Hijri era marker (هـ / AH); the header adds it once below.
  hijri = hijri.replace(/\s*(?:هـ|ه|AH)\s*$/i, "").trim();

  return { hijri };
}

export default function HomeScreen() {
  const { profile, session } = useAuth();
  const colors = useColors();
  const { language, isRTL } = useLocalization();
  const isAr = language === "ar";
  const userId = session?.user?.id ?? "";
  const textAlign = isRTL ? "right" : "left";
  const writingDirection = isRTL ? "rtl" : "ltr";

  const [dashboard, setDashboard] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  // Kept so the undo action still targets the right group after the list reorders.
  const [undoGroupId, setUndoGroupId] = useState<string | null>(null);
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [showGregorianDate, setShowGregorianDate] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    const result = await getMyDashboard();
    if (result.error || !result.data) {
      setError(
        result.error ??
          (isAr ? "تعذّر تحميل بياناتك." : "Could not load your dashboard."),
      );
      setLoading(false);
      return;
    }
    setDashboard(result.data);
    setLoading(false);
  }, [isAr]);

  const [hasUnread, setHasUnread] = useState(false);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      void hasUnreadNotifications().then((value) => { if (active) setHasUnread(value); }).catch(() => undefined);
      return () => { active = false; };
    }, []),
  );

  useFocusEffect(
    useCallback(() => {
      setCurrentDate(new Date());
      void AsyncStorage.getItem(SHOW_GREGORIAN_DATE_KEY)
        .then((value) => setShowGregorianDate(value === "true"))
        .catch(() => setShowGregorianDate(false));
      void load();
    }, [load]),
  );

  // Pick the primary group: first group with an active plan not yet completed today,
  // otherwise first group with an active plan, otherwise first group overall.
  const primaryGroup = useMemo(
    () => dashboard?.groups[0] ?? null,
    [dashboard],
  );

  const handleCompletePrimary = async () => {
    if (!primaryGroup || submitting || primaryGroup.myCompletedToday || !primaryGroup.activePlan) {
      return;
    }
    setSubmitting(true);
    setError(null);
    setFeedback(null);
    const result = await recordWirdCompletion(primaryGroup.id);
    setSubmitting(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setUndoGroupId(primaryGroup.id);
    setFeedback(
      isAr
        ? `تم تسجيل وِردك اليوم في «${primaryGroup.name}».`
        : `Recorded today's wird for "${primaryGroup.name}".`,
    );
    await load();
  };

  const handleUndo = async (groupId: string) => {
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    setFeedback(null);
    const result = await undoWirdCompletion(groupId);
    setSubmitting(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setUndoGroupId(null);
    await load();
  };

  const handleStartSolo = async (pages: number) => {
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    const result = await startSoloWird({
      name: isAr ? "وِردي" : "My wird",
      timezone: profile?.timezone ?? "UTC",
      pages,
    });
    setSubmitting(false);
    // Reload either way: the group may exist even if saving its plan failed.
    await load();
    if (result.error) setError(result.error);
  };

  const displayName = profile?.displayName ?? (isAr ? "صديق وِرد" : "Reader");
  const stats = dashboard?.stats;
  const weekDays = stats?.weekDays ?? [];

  const memberCompletionPct = primaryGroup
    ? primaryGroup.memberCount > 0
      ? Math.round((primaryGroup.completedTodayCount / primaryGroup.memberCount) * 100)
      : 0
    : 0;

  return (
    <Screen>
      <View style={{ gap: spacing.section }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: spacing.md,
          }}
        >
          <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: spacing.md }}>
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: radii.control,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Image
                source={logoIcon}
                style={{ width: 32, height: 32 }}
                resizeMode="contain"
                accessibilityLabel="WIRD"
              />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text
                style={[
                  typography.caption,
                  { color: colors.textSecondary, textAlign, writingDirection },
                ]}
              >
                {isAr ? "السلام عليكم،" : "Welcome back,"}
              </Text>
              <Text
                style={[
                  typography.sectionTitle,
                  { color: colors.textPrimary, textAlign, writingDirection },
                ]}
              >
                {displayName}
              </Text>
              <View style={{ gap: 1 }}>
                {showGregorianDate ? (
                  <Text
                    style={[
                      typography.caption,
                      { color: colors.primaryText, textAlign, writingDirection },
                    ]}
                  >
                    {new Intl.DateTimeFormat(language === "ar" ? "ar" : "en", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    }).format(currentDate)}
                  </Text>
                ) : null}
                <Text
                  style={[
                    typography.tabLabel,
                    { color: colors.textSecondary, textAlign, writingDirection },
                  ]}
                >
                  {formatHeaderDates(currentDate, language).hijri} {isAr ? "هـ" : "AH"}
                </Text>
              </View>
            </View>
          </View>
          <View>
          <IconButton
            icon="notifications-outline"
            accessibilityLabel={isAr ? "الإشعارات" : "Notifications"}
            onPress={() => router.push("/notifications" as never)}
          />
          {hasUnread ? <View pointerEvents="none" style={{ position: "absolute", top: 8, right: 8, width: 10, height: 10, borderRadius: radii.pill, backgroundColor: colors.brass }} /> : null}
          </View>
        </View>

        <View style={{ gap: spacing.xs + 2 }}>
          <Text
            style={[
              typography.display,
              { color: colors.textPrimary, textAlign, writingDirection },
            ]}
          >
            {isAr
              ? "قراءة يسيرة،\nوثبات يدوم."
              : "A little reading,\na lot of steadiness."}
          </Text>
        </View>

        {feedback ? (
          <FeedbackBanner
            message={feedback}
            tone="success"
            actionLabel={isAr ? "تراجع" : "Undo"}
            onAction={undoGroupId ? () => void handleUndo(undoGroupId) : undefined}
          />
        ) : null}

        {error ? (
          <FeedbackBanner
            message={error}
            tone="error"
            actionLabel={isAr ? "إعادة المحاولة" : "Retry"}
            onAction={() => void load()}
          />
        ) : null}

        {loading ? (
          <View style={{ gap: spacing.xl }}>
            <Skeleton height={180} borderRadius={sizing.cardRadius} />
            <Skeleton height={135} borderRadius={sizing.cardRadius} />
            <Skeleton height={100} borderRadius={sizing.cardRadius} />
          </View>
        ) : (
          <>
            {primaryGroup ? (
              <Card variant="elevated" style={{ gap: spacing.xl }}>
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
                      {isAr ? "وِرد اليوم" : "TODAY'S WIRD"}
                    </Text>
                    <Text
                      style={[
                        typography.screenTitle,
                        { color: colors.textPrimary, textAlign, writingDirection },
                      ]}
                    >
                      {primaryGroup.activePlan
                        ? formatWirdPlanLabel(primaryGroup.activePlan, isAr)
                        : isAr
                          ? "لا توجد خطة نشطة"
                          : "No active plan yet"}
                    </Text>
                    <Text
                      style={[
                        typography.caption,
                        { color: colors.textSecondary, textAlign, writingDirection },
                      ]}
                    >
                      {isAr
                        ? `${primaryGroup.name} · ${primaryGroup.memberCount} أعضاء`
                        : `${primaryGroup.name} · ${primaryGroup.memberCount} ${
                            primaryGroup.memberCount === 1 ? "member" : "members"
                          }`}
                    </Text>
                  </View>
                  <Badge
                    label={
                      !primaryGroup.activePlan
                        ? isAr
                          ? "بانتظار الخطة"
                          : "Awaiting plan"
                        : primaryGroup.myCompletedToday
                          ? isAr
                            ? "مكتمل"
                            : "Completed"
                          : isAr
                            ? "قيد القراءة"
                            : "In progress"
                    }
                    tone={
                      primaryGroup.myCompletedToday
                        ? "success"
                        : primaryGroup.activePlan
                          ? "warning"
                          : "neutral"
                    }
                    dot={Boolean(primaryGroup.activePlan && !primaryGroup.myCompletedToday)}
                  />
                </View>

                {primaryGroup.activePlan ? (
                  <View style={{ gap: spacing.sm }}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", gap: spacing.sm }}>
                      <Text style={[typography.label, { color: colors.textPrimary }]}>
                        {isAr
                          ? `${primaryGroup.completedTodayCount} من ${primaryGroup.memberCount} أتمّوا اليوم`
                          : `${primaryGroup.completedTodayCount} of ${primaryGroup.memberCount} completed today`}
                      </Text>
                      <Text style={[typography.label, { color: colors.textSecondary }]}>
                        {memberCompletionPct}%
                      </Text>
                    </View>
                    <ProgressBar
                      value={memberCompletionPct}
                      tone={primaryGroup.myCompletedToday ? "success" : "primary"}
                      height={10}
                    />
                  </View>
                ) : (
                  <Text
                    style={[
                      typography.caption,
                      { color: colors.textSecondary, textAlign, writingDirection },
                    ]}
                  >
                    {isAr
                      ? "حدّد خطة ورد نشطة من شاشة المجموعة لتفعيل تسجيل الإتمام اليومي."
                      : "Set an active wird plan inside the group screen to enable daily completion tracking."}
                  </Text>
                )}

                <View style={{ gap: spacing.md }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                    <View style={{ flex: 1 }}>
                      <PrimaryButton
                        title={isAr ? "افتح المصحف" : "Open Quran"}
                        icon="book-outline"
                        onPress={() => router.push("/quran" as never)}
                      />
                    </View>
                    {primaryGroup.activePlan ? (
                      <IconButton
                        icon={
                          primaryGroup.myCompletedToday
                            ? "checkmark-circle"
                            : "checkmark-circle-outline"
                        }
                        variant={primaryGroup.myCompletedToday ? "filled" : "surface"}
                        disabled={primaryGroup.myCompletedToday || submitting}
                        accessibilityLabel={
                          primaryGroup.myCompletedToday
                            ? isAr
                              ? "تم إتمام ورد اليوم"
                              : "Completed today"
                            : isAr
                              ? "أتممت وردي اليوم"
                              : "I completed my wird"
                        }
                        onPress={() => void handleCompletePrimary()}
                      />
                    ) : (
                      <IconButton
                        icon="settings-outline"
                        accessibilityLabel={isAr ? "إدارة المجموعة" : "Open group"}
                        onPress={() =>
                          router.push(`/group/${primaryGroup.id}` as never)
                        }
                      />
                    )}
                  </View>

                  {primaryGroup.activePlan && !primaryGroup.myCompletedToday ? (
                    <PrimaryButton
                      title={
                        submitting
                          ? isAr
                            ? "جارٍ التسجيل…"
                            : "Recording…"
                          : isAr
                            ? "أتممت وِردي اليوم"
                            : "I completed my wird"
                      }
                      icon="checkmark-circle-outline"
                      loading={submitting}
                      onPress={() => void handleCompletePrimary()}
                    />
                  ) : null}

                  {primaryGroup.myCompletedToday && !feedback ? (
                    <SecondaryButton
                      title={isAr ? "تراجع عن إتمام اليوم" : "Undo today's completion"}
                      disabled={submitting}
                      onPress={() => void handleUndo(primaryGroup.id)}
                    />
                  ) : null}
                </View>
              </Card>
            ) : (
              dashboard ? <View style={{ gap: spacing.md }}>
                <EmptyState
                  icon="book-outline"
                  title={isAr ? "ابدأ وِردك اليوم" : "Start your wird today"}
                  description={
                    isAr
                      ? "اختر مقدارك اليومي وابدأ لوحدك، وتقدر تدعو أصدقاءك لاحقًا."
                      : "Pick a daily amount and start on your own. You can invite friends later."
                  }
                />
                {[1, 2, 4].map((pages) => (
                  <PrimaryButton
                    key={pages}
                    title={
                      isAr
                        ? pages === 1 ? "صفحة يوميًا" : pages === 2 ? "صفحتان يوميًا" : `${pages} صفحات يوميًا`
                        : `${pages} ${pages === 1 ? "page" : "pages"} a day`
                    }
                    disabled={submitting}
                    onPress={() => void handleStartSolo(pages)}
                  />
                ))}
                <SecondaryButton
                  title={isAr ? "أو انضم إلى مجموعة" : "Or join a group"}
                  onPress={() => router.push("/(tabs)/groups" as never)}
                />
              </View> : null
            )}

            <Card style={{ gap: spacing.lg }}>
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
                      {isAr ? "سلسلة الالتزام" : "Personal streak"}
                    </Text>
                    <Text style={[typography.screenTitle, { color: colors.textPrimary, textAlign, writingDirection }]}>
                      {isAr
                        ? `${stats?.currentStreak ?? 0} يوم`
                        : `${stats?.currentStreak ?? 0} ${
                            (stats?.currentStreak ?? 0) === 1 ? "day" : "days"
                          }`}
                    </Text>
                  </View>
                </View>
                <Badge
                  label={
                    isAr
                      ? `الأفضل ${stats?.longestStreak ?? 0} يوم`
                      : `Best ${stats?.longestStreak ?? 0}d`
                  }
                  tone="warning"
                />
              </View>

              {weekDays.length > 0 ? (
                <View style={{ flexDirection: "row", gap: spacing.sm }}>
                  {weekDays.map((day) => (
                    <View key={day.date} style={{ flex: 1, alignItems: "center", gap: 6 }}>
                      <View
                        style={{
                          height: 10,
                          width: "100%",
                          borderRadius: radii.pill,
                          backgroundColor: day.done ? colors.primary : colors.sage,
                        }}
                      />
                      <Text style={[typography.tabLabel, { color: colors.textSecondary }]}>
                        {weekdayLabel(day.date, language)}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}

              <Text style={[typography.caption, { color: colors.textSecondary, textAlign, writingDirection }]}>
                {isAr
                  ? "وتيرتك تخصك وحدك؛ تُحتسب سلسلتك على الخادم وفق منطقتك الزمنية."
                  : "Your rhythm is yours. Streaks are verified on the server in your timezone."}
              </Text>
            </Card>

            <View>
              <SectionHeader
                title={isAr ? "مجموعاتك" : "Your groups"}
                actionLabel={isAr ? "عرض الكل" : "See all"}
                href="/(tabs)/groups"
              />
              {(dashboard?.groups.length ?? 0) > 0 ? (
                <View style={{ gap: spacing.md }}>
                  {dashboard!.groups.slice(0, 3).map((group) => {
                    const pct =
                      group.memberCount > 0
                        ? (group.completedTodayCount / group.memberCount) * 100
                        : 0;
                    return (
                      <Pressable
                        key={group.id}
                        accessibilityRole="button"
                        onPress={() => router.push(`/group/${group.id}` as never)}
                        style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
                      >
                        <Card style={{ gap: spacing.md }}>
                          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                            <Avatar
                              initials={shortInitials(group.id, group.name)}
                              tone="primary"
                              size={42}
                            />
                            <View style={{ flex: 1, gap: 2 }}>
                              <Text style={[typography.bodyStrong, { color: colors.textPrimary, textAlign, writingDirection }]}>
                                {group.name}
                              </Text>
                              <Text style={[typography.caption, { color: colors.textSecondary, textAlign, writingDirection }]}>
                                {isAr
                                  ? `${group.completedTodayCount}/${group.memberCount} أتمّوا اليوم`
                                  : `${group.completedTodayCount}/${group.memberCount} completed today`}
                              </Text>
                            </View>
                            <View style={{ alignItems: isRTL ? "flex-start" : "flex-end" }}>
                              <Text style={[typography.cardTitle, { color: colors.primaryText }]}>
                                {group.myCurrentStreak}
                              </Text>
                              <Text style={[typography.tabLabel, { color: colors.textSecondary }]}>
                                {isAr ? "أيام متتالية" : "day streak"}
                              </Text>
                            </View>
                          </View>
                          <ProgressBar value={pct} />
                        </Card>
                      </Pressable>
                    );
                  })}
                </View>
              ) : (
                <Card>
                  <Text style={[typography.body, { color: colors.textSecondary, textAlign, writingDirection }]}>
                    {isAr
                      ? "لم تنضم إلى أي مجموعة بعد."
                      : "You have not joined any groups yet."}
                  </Text>
                </Card>
              )}
            </View>

            <View>
              <SectionHeader
                title={isAr ? "أحدث الأنشطة" : "Recent activity"}
                actionLabel={isAr ? "عرض الكل" : "See all"}
                href="/(tabs)/activity"
              />
              {(dashboard?.recentActivity.length ?? 0) > 0 ? (
                <Card padded={false}>
                  {dashboard!.recentActivity.slice(0, 4).map((item, index) => (
                    <View key={item.id}>
                      {index > 0 ? <Divider /> : null}
                      <ListItem
                        title={
                          item.userId === userId
                            ? isAr
                              ? "أنت"
                              : "You"
                            : item.displayName
                        }
                        subtitle={
                          item.groupName
                            ? `${item.groupName} · ${item.createdAt.slice(0, 10)}`
                            : item.createdAt.slice(0, 10)
                        }
                        leading={
                          <Avatar
                            initials={shortInitials(item.userId, item.displayName)}
                            tone={item.userId === userId ? "primary" : "sage"}
                            size={40}
                            imageUrl={item.avatarUrl}
                          />
                        }
                        trailing={
                          <Badge
                            label={isAr ? "أتمّ وِرده" : "Completed"}
                            tone="success"
                          />
                        }
                      />
                    </View>
                  ))}
                </Card>
              ) : (
                <Card>
                  <Text style={[typography.body, { color: colors.textSecondary, textAlign, writingDirection }]}>
                    {isAr
                      ? "لا يوجد نشاط في مجموعاتك بعد. ابدأ بإتمام وِرد اليوم!"
                      : "No activity in your groups yet. Complete today's wird to get started."}
                  </Text>
                </Card>
              )}
            </View>
          </>
        )}
      </View>
    </Screen>
  );
}
