import { Ionicons } from "@expo/vector-icons";
import { Link, router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Image, Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import {
  Avatar,
  Card,
  EmptyState,
  IconButton,
  Pill,
  PrimaryButton,
  ProgressBar,
  SecondaryButton,
  SectionHeader,
  Skeleton,
} from "@/components/ui/wird-ui";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import {
  formatServerDate,
  formatWirdPlanLabel,
  shortInitials,
  weekdayLabel,
} from "@/lib/format";
import { useLocalization } from "@/lib/localization-provider";
import { formatActivitySummary } from "@/lib/localized-events";
import {
  getUnreadNotificationCount,
  subscribeToNotifications,
} from "@/services/supabase/notifications";
import { getMyDashboard, recordWirdCompletion } from "@/services/supabase/wird";
import type { DashboardSummary } from "@/types/domain";

const logoIcon = require("@/assets/images/wird-logo-mark.png");

export default function HomeScreen() {
  const { profile, session } = useAuth();
  const colors = useColors();
  const { language, t } = useLocalization();
  const isAr = language === "ar";
  const userId = session?.user?.id ?? "";

  const [dashboard, setDashboard] = useState<DashboardSummary | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadUnread = useCallback(async () => {
    if (!userId) return;
    const res = await getUnreadNotificationCount(userId);
    if (!res.error && typeof res.data === "number") {
      setUnreadCount(res.data);
    }
  }, [userId]);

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

  useFocusEffect(
    useCallback(() => {
      void load();
      void loadUnread();
    }, [load, loadUnread]),
  );

  useEffect(() => {
    if (!userId) return;
    return subscribeToNotifications(userId, () => {
      void loadUnread();
    });
  }, [userId, loadUnread]);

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
    setFeedback(
      isAr
        ? `تم تسجيل وِردك اليوم في «${primaryGroup.name}».`
        : `Recorded today's wird for "${primaryGroup.name}".`,
    );
    await load();
  };

  const displayName = profile?.displayName ?? (isAr ? "صديق وِرد" : "Reader");
  const dateLabel = dashboard?.serverToday
    ? formatServerDate(dashboard.serverToday, language)
    : "";
  const stats = dashboard?.stats;
  const weekDays = stats?.weekDays ?? [];

  const memberCompletionPct = primaryGroup
    ? primaryGroup.memberCount > 0
      ? Math.round((primaryGroup.completedTodayCount / primaryGroup.memberCount) * 100)
      : 0
    : 0;

  return (
    <AppScreen>
      <View className="gap-7">
        {/* Greeting Header */}
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-3">
            <View
              style={{
                shadowColor: colors.primary,
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.16,
                shadowRadius: 8,
                elevation: 3,
              }}
              className="h-12 w-12 items-center justify-center"
            >
              <Image
                source={logoIcon}
                className="h-full w-full"
                resizeMode="contain"
                accessibilityLabel="WIRD"
              />
            </View>
            <View className="gap-0.5">
              <Text className="text-sm text-muted">
                {isAr ? "السلام عليكم،" : "Welcome back,"}
              </Text>
              <Text className="text-xl font-bold text-foreground">
                {displayName}
              </Text>
            </View>
          </View>
          <IconButton
            icon="notifications-outline"
            badgeCount={unreadCount}
            accessibilityLabel={t("notifications.title")}
            onPress={() => router.push("/notifications" as never)}
          />
        </View>

        {/* Daily Reflection Headline */}
        <View className="gap-1.5">
          {dateLabel ? (
            <Text className="text-sm font-bold text-primary">{dateLabel}</Text>
          ) : null}
          <Text className="text-3xl font-bold leading-tight text-foreground">
            {isAr
              ? "قراءة يسيرة،\nوثبات يدوم."
              : "A little reading,\na lot of steadiness."}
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

        {loading ? (
          <View className="gap-5">
            <Skeleton height={180} borderRadius={24} />
            <Skeleton height={135} borderRadius={24} />
            <Skeleton height={100} borderRadius={24} />
          </View>
        ) : (
          <>
            {/* Hero Card: Today's Wird */}
            {primaryGroup ? (
              <Card variant="hero" className="gap-5">
                <View className="flex-row items-start justify-between gap-3">
                  <View className="flex-1 gap-1">
                    <Text className="text-xs font-bold uppercase tracking-[1.5px] text-primary">
                      {isAr ? "وِرد اليوم" : "TODAY'S WIRD"}
                    </Text>
                    <Text className="text-2xl font-bold text-foreground">
                      {primaryGroup.activePlan
                        ? formatWirdPlanLabel(primaryGroup.activePlan, isAr)
                        : isAr
                          ? "لا توجد خطة نشطة"
                          : "No active plan yet"}
                    </Text>
                    <Text className="text-sm text-muted">
                      {isAr
                        ? `${primaryGroup.name} · ${primaryGroup.memberCount} أعضاء`
                        : `${primaryGroup.name} · ${primaryGroup.memberCount} ${
                            primaryGroup.memberCount === 1 ? "member" : "members"
                          }`}
                    </Text>
                  </View>
                  <Pill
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
                          ? "accent"
                          : "neutral"
                    }
                  />
                </View>

                {primaryGroup.activePlan ? (
                  <View className="gap-2">
                    <View className="flex-row justify-between">
                      <Text className="text-sm font-bold text-foreground">
                        {isAr
                          ? `${primaryGroup.completedTodayCount} من ${primaryGroup.memberCount} أتمّوا اليوم`
                          : `${primaryGroup.completedTodayCount} of ${primaryGroup.memberCount} completed today`}
                      </Text>
                      <Text className="text-sm font-semibold text-muted">
                        {memberCompletionPct}%
                      </Text>
                    </View>
                    <ProgressBar
                      value={memberCompletionPct}
                      color={
                        primaryGroup.myCompletedToday
                          ? colors.success
                          : colors.primary
                      }
                      height={10}
                    />
                  </View>
                ) : (
                  <Text className="text-sm leading-5 text-muted">
                    {isAr
                      ? "حدّد خطة ورد نشطة من شاشة المجموعة لتفعيل تسجيل الإتمام اليومي."
                      : "Set an active wird plan inside the group screen to enable daily completion tracking."}
                  </Text>
                )}

                <View className="flex-row items-center gap-3">
                  <Link
                    href={`/quran?groupId=${primaryGroup.id}` as never}
                    className="flex-1 rounded-2xl bg-primary px-4 py-3.5 text-center text-[15px] font-bold text-background"
                  >
                    {isAr ? "افتح المصحف" : "Open Quran"}
                  </Link>
                  {primaryGroup.activePlan ? (
                    <IconButton
                      icon={
                        primaryGroup.myCompletedToday
                          ? "checkmark-circle"
                          : "checkmark-circle-outline"
                      }
                      filled={primaryGroup.myCompletedToday}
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
                    compact
                    loading={submitting}
                    onPress={() => void handleCompletePrimary()}
                  />
                ) : null}
              </Card>
            ) : (
              <EmptyState
                icon="book-outline"
                title={isAr ? "ابدأ أول ورد جماعي" : "Start your first shared wird"}
                description={
                  isAr
                    ? "أنشئ مجموعة خاصة أو اقبل دعوة من صديق لتتابع وردك اليومي هنا."
                    : "Create a private group or accept a friend's invite to track your daily wird here."
                }
                actionLabel={isAr ? "الانتقال إلى المجموعات" : "Go to groups"}
                onAction={() => router.push("/(tabs)/groups" as never)}
              />
            )}

            {/* Personal Streak Card */}
            <Card variant="elevated" className="gap-4">
              <View className="flex-row items-center justify-between gap-3">
                <View className="flex-row items-center gap-3">
                  <View
                    style={{ backgroundColor: `${colors.accent}20` }}
                    className="h-12 w-12 items-center justify-center rounded-2xl"
                  >
                    <Ionicons name="flame" size={24} color={colors.accent} />
                  </View>
                  <View>
                    <Text className="text-sm text-muted">
                      {isAr ? "سلسلة الالتزام" : "Personal streak"}
                    </Text>
                    <Text className="text-2xl font-bold text-foreground">
                      {isAr
                        ? `${stats?.currentStreak ?? 0} يوم`
                        : `${stats?.currentStreak ?? 0} ${
                            (stats?.currentStreak ?? 0) === 1 ? "day" : "days"
                          }`}
                    </Text>
                  </View>
                </View>
                <Pill
                  label={
                    isAr
                      ? `الأفضل ${stats?.longestStreak ?? 0} يوم`
                      : `Best ${stats?.longestStreak ?? 0}d`
                  }
                  tone="accent"
                />
              </View>

              {weekDays.length > 0 ? (
                <View className="flex-row gap-2">
                  {weekDays.map((day) => (
                    <View key={day.date} className="flex-1 items-center gap-1.5">
                      <View
                        style={{
                          backgroundColor: day.done
                            ? colors.primary
                            : colors.surfaceMuted,
                        }}
                        className="h-2.5 w-full rounded-full"
                      />
                      <Text className="text-[11px] font-semibold text-muted">
                        {weekdayLabel(day.date, language)}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}

              <Text className="text-xs leading-5 text-muted">
                {isAr
                  ? "وتيرتك تخصك وحدك؛ تُحتسب سلسلتك على الخادم وفق منطقتك الزمنية."
                  : "Your rhythm is yours. Streaks are verified on the server in your timezone."}
              </Text>
            </Card>

            {/* Groups Section */}
            <View>
              <SectionHeader
                title={isAr ? "مجموعاتك" : "Your groups"}
                action={isAr ? "عرض الكل" : "See all"}
                href="/(tabs)/groups"
              />
              {(dashboard?.groups.length ?? 0) > 0 ? (
                dashboard!.groups.slice(0, 3).map((group) => {
                  const pct =
                    group.memberCount > 0
                      ? (group.completedTodayCount / group.memberCount) * 100
                      : 0;
                  return (
                    <Link
                      href={`/group/${group.id}` as never}
                      key={group.id}
                      className="mb-3 rounded-2xl border border-border bg-surface p-4"
                    >
                      <View className="flex-row items-center gap-3">
                        <Avatar
                          initials={shortInitials(group.id, group.name)}
                          color={colors.primary}
                          size={42}
                        />
                        <View className="flex-1">
                          <Text className="font-bold text-foreground">
                            {group.name}
                          </Text>
                          <Text className="text-xs text-muted">
                            {isAr
                              ? `${group.completedTodayCount}/${group.memberCount} أتمّوا اليوم`
                              : `${group.completedTodayCount}/${group.memberCount} completed today`}
                          </Text>
                        </View>
                        <View className="items-end">
                          <Text className="text-base font-bold text-primary">
                            {group.myCurrentStreak}
                          </Text>
                          <Text className="text-[10px] text-muted">
                            {isAr ? "أيام متتالية" : "day streak"}
                          </Text>
                        </View>
                      </View>
                      <View className="mt-3">
                        <ProgressBar value={pct} />
                      </View>
                    </Link>
                  );
                })
              ) : (
                <Card className="p-4">
                  <Text className="text-sm text-muted">
                    {isAr
                      ? "لم تنضم إلى أي مجموعة بعد."
                      : "You have not joined any groups yet."}
                  </Text>
                </Card>
              )}
            </View>

            {/* Recent Group Activity */}
            <View>
              <SectionHeader
                title={isAr ? "أحدث الأنشطة" : "Recent activity"}
                action={isAr ? "عرض الكل" : "See all"}
                href="/(tabs)/activity"
              />
              {(dashboard?.recentActivity.length ?? 0) > 0 ? (
                <Card className="gap-4 p-4">
                  {dashboard!.recentActivity.slice(0, 4).map((item, index) => (
                    <View
                      key={item.id}
                      style={
                        index > 0
                          ? {
                              borderTopWidth: 1,
                              borderTopColor: colors.border,
                              paddingTop: 12,
                            }
                          : undefined
                      }
                      className="flex-row items-center gap-3"
                    >
                      <Avatar
                        initials={shortInitials(item.userId, item.displayName)}
                        color={
                          item.userId === userId ? colors.primary : colors.accent
                        }
                        size={40}
                        imageUrl={item.avatarUrl}
                      />
                      <View className="flex-1">
                        <Text className="font-bold text-foreground">
                          {item.userId === userId
                            ? t("common.you")
                            : item.displayName}
                        </Text>
                        <Text className="text-xs text-muted">
                          {formatActivitySummary(item, language)} ·{" "}
                          {item.createdAt.slice(0, 10)}
                        </Text>
                      </View>
                      <Pill
                        label={
                          item.action === "streak_milestone" && item.metadata?.days
                            ? t("activity.milestoneBadge", {
                                days: item.metadata.days,
                              })
                            : t("activity.completedBadge")
                        }
                        tone={
                          item.action === "streak_milestone"
                            ? "accent"
                            : "success"
                        }
                      />
                    </View>
                  ))}
                </Card>
              ) : (
                <Card className="p-4">
                  <Text className="text-sm text-muted">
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
    </AppScreen>
  );
}
