import { Ionicons } from "@expo/vector-icons";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Text, View } from "react-native";

import { AuthGuard } from "@/components/auth-guard";
import { AppScreen } from "@/components/ui/app-screen";
import {
  Avatar,
  Card,
  IconButton,
  Pill,
  PrimaryButton,
  SecondaryButton,
  SectionHeader,
  Skeleton,
} from "@/components/ui/wird-ui";
import { calculateStreak } from "@/features/streaks/engine";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import { useLocalization } from "@/lib/localization-provider";
import { listMyGroups } from "@/services/supabase/social";
import {
  getActiveWirdPlan,
  listGroupCompletions,
  recordWirdCompletion,
} from "@/services/supabase/wird";
import type { Group, GroupWirdPlan, WirdCompletion } from "@/types/domain";

export default function GroupDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const { language, isRTL } = useLocalization();
  const isAr = language === "ar";
  const colors = useColors();
  const userId = session?.user?.id ?? "";

  const [group, setGroup] = useState<Group | null>(null);
  const [plan, setPlan] = useState<GroupWirdPlan | null>(null);
  const [completions, setCompletions] = useState<WirdCompletion[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    const [groupsRes, planRes, compRes] = await Promise.all([
      listMyGroups(),
      getActiveWirdPlan(id),
      listGroupCompletions(id),
    ]);
    if (groupsRes.error) {
      setError(groupsRes.error);
    } else {
      setGroup((groupsRes.data ?? []).find((g) => g.id === id) ?? null);
    }
    if (!planRes.error) setPlan(planRes.data ?? null);
    if (!compRes.error) setCompletions(compRes.data ?? []);
    setLoading(false);
  }, [id]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  const myDates = useMemo(
    () => completions.filter((c) => c.userId === userId).map((c) => c.wirdDate),
    [completions, userId],
  );
  // Display reference only; authoritative completion date is computed on the server in record_wird_completion()
  const localTodayRef = new Date().toISOString().slice(0, 10);
  const streak = useMemo(
    () => calculateStreak(myDates, localTodayRef),
    [myDates, localTodayRef],
  );
  const completedToday = myDates.includes(localTodayRef);

  const handleComplete = async () => {
    if (!id || submitting || completedToday) return;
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

  return (
    <AuthGuard>
      <AppScreen>
        <Stack.Screen options={{ title: group?.name ?? "Group" }} />
        <View className="gap-6">
          <View className="flex-row items-center justify-between">
            <IconButton
              icon={isRTL ? "arrow-forward" : "arrow-back"}
              accessibilityLabel={isAr ? "رجوع" : "Back"}
              onPress={() => router.back()}
            />
            <Pill label={isAr ? "مجموعة خاصة" : "Private group"} tone="primary" />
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
          ) : (
            <>
              <View className="items-center gap-3">
                <Avatar
                  initials={(group?.name ?? "G").slice(0, 2).toUpperCase()}
                  color={colors.primary}
                  size={80}
                />
                <Text className="text-center text-3xl font-bold text-foreground">
                  {group?.name ?? (isAr ? "مجموعة خاصة" : "Private Group")}
                </Text>
                <Text className="text-sm text-muted">
                  {isAr
                    ? `المنطقة الزمنية: ${group?.timezone ?? "UTC"}`
                    : `Timezone: ${group?.timezone ?? "UTC"} · Private group`}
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

              {/* Streak Card */}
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
                      <Text className="text-3xl font-bold text-foreground">
                        {isAr
                          ? `${streak.currentStreak} يوماً`
                          : `${streak.currentStreak} days`}
                      </Text>
                    </View>
                  </View>
                  <Pill
                    label={
                      isAr
                        ? `الأفضل ${streak.longestStreak}ي`
                        : `Best ${streak.longestStreak}d`
                    }
                    tone="accent"
                  />
                </View>
                <View
                  style={{ borderTopWidth: 1, borderTopColor: colors.border }}
                  className="flex-row justify-between pt-3"
                >
                  <Text className="text-sm font-bold text-muted">
                    {isAr ? "خطة الوِرد النشطة" : "Active wird plan"}
                  </Text>
                  <Text className="text-sm font-bold text-foreground">
                    {plan
                      ? `${plan.targetAmount} ${plan.unitType}`
                      : isAr
                        ? "لم تُحدّد بعد"
                        : "Not set yet"}
                  </Text>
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
                        ? "موثّق على الخادم وفق المنطقة الزمنية للمجموعة"
                        : "Verified on the server in the group's timezone"}
                    </Text>
                  </View>
                  <Pill
                    label={
                      completedToday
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
                  icon={completedToday ? "checkmark-circle" : "checkmark-circle-outline"}
                  loading={submitting}
                  disabled={completedToday}
                  onPress={() => void handleComplete()}
                />
              </Card>

              {/* Recent Completions */}
              <View>
                <SectionHeader
                  title={isAr ? "أحدث الإتمامات" : "Recent completions"}
                  action={isAr ? "دعوة صديق" : "Invite"}
                  href="/friends/add"
                />
                {completions.length > 0 ? (
                  <Card className="p-2">
                    {completions.slice(0, 10).map((item, idx) => (
                      <View
                        key={item.id}
                        style={
                          idx > 0
                            ? { borderTopWidth: 1, borderTopColor: colors.border }
                            : undefined
                        }
                        className="flex-row items-center gap-3 px-3 py-3"
                      >
                        <Ionicons
                          name="checkmark-circle"
                          size={20}
                          color={colors.success}
                        />
                        <View className="flex-1">
                          <Text className="font-bold text-foreground">
                            {item.userId === userId
                              ? isAr
                                ? "أنت"
                                : "You"
                              : isAr
                                ? `عضو ${item.userId.slice(0, 8)}`
                                : `Member ${item.userId.slice(0, 8)}`}
                          </Text>
                          <Text className="text-xs text-muted">
                            {item.wirdDate}
                          </Text>
                        </View>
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
            </>
          )}
        </View>
      </AppScreen>
    </AuthGuard>
  );
}
