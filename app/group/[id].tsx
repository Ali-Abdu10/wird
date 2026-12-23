import { Ionicons } from "@expo/vector-icons";
import { Stack, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";

import { AuthGuard } from "@/components/auth-guard";
import { AppScreen } from "@/components/ui/app-screen";
import {
  Avatar,
  Card,
  Pill,
  PrimaryButton,
  SecondaryButton,
  SectionHeader,
} from "@/components/ui/wird-ui";
import { calculateStreak } from "@/features/streaks/engine";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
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
  const streak = useMemo(() => calculateStreak(myDates, localTodayRef), [myDates, localTodayRef]);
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
    setFeedback("Your wird for today has been recorded.");
    await load();
  };

  return (
    <AuthGuard>
      <AppScreen>
        <Stack.Screen options={{ title: group?.name ?? "Group" }} />
        <View className="gap-6">
          {loading ? (
            <View className="items-center py-12">
              <ActivityIndicator color={colors.primary} />
            </View>
          ) : (
            <>
              <View className="items-center gap-3">
                <Avatar
                  initials={(group?.name ?? "G").slice(0, 2).toUpperCase()}
                  color="#176B5B"
                  size={78}
                />
                <Text className="text-3xl font-bold text-foreground">
                  {group?.name ?? "Private Group"}
                </Text>
                <Text className="text-sm text-muted">
                  Timezone: {group?.timezone ?? "UTC"} · Private group
                </Text>
              </View>

              {feedback ? (
                <View className="rounded-2xl bg-success/10 p-3">
                  <Text className="text-sm font-bold text-success">{feedback}</Text>
                </View>
              ) : null}

              {error ? (
                <View className="gap-2 rounded-2xl bg-error/10 p-3">
                  <Text className="text-sm text-error">{error}</Text>
                  <SecondaryButton title="Retry" compact onPress={() => void load()} />
                </View>
              ) : null}

              <Card className="gap-4">
                <View className="flex-row items-center justify-between">
                  <View>
                    <Text className="text-sm text-muted">Your streak in this group</Text>
                    <Text className="text-3xl font-bold text-foreground">
                      {streak.currentStreak} days
                    </Text>
                  </View>
                  <Pill label={`Best ${streak.longestStreak}d`} tone="success" />
                </View>
                <View className="flex-row justify-between">
                  <Text className="text-sm font-bold text-muted">Active wird plan</Text>
                  <Text className="text-sm font-bold text-foreground">
                    {plan ? `${plan.targetAmount} ${plan.unitType}` : "Not set yet"}
                  </Text>
                </View>
              </Card>

              <Card className="gap-4">
                <View className="flex-row items-center gap-3">
                  <View className="h-11 w-11 items-center justify-center rounded-2xl bg-primary/10">
                    <Ionicons name="book-outline" size={22} color="#176B5B" />
                  </View>
                  <View className="flex-1">
                    <Text className="font-bold text-foreground">Today&apos;s completion</Text>
                    <Text className="text-xs text-muted">
                      Verified on the server in the group&apos;s timezone
                    </Text>
                  </View>
                  <Pill
                    label={completedToday ? "Completed" : "Pending"}
                    tone={completedToday ? "success" : "neutral"}
                  />
                </View>
                <PrimaryButton
                  title={
                    completedToday
                      ? "Completed today"
                      : submitting
                        ? "Recording…"
                        : "I completed my wird"
                  }
                  onPress={() => void handleComplete()}
                />
              </Card>

              <View>
                <SectionHeader title="Recent completions" action="Invite" href="/friends/add" />
                {completions.length > 0 ? (
                  completions.slice(0, 10).map((item) => (
                    <View
                      key={item.id}
                      className="mb-3 flex-row items-center gap-3 rounded-2xl border border-border bg-surface p-3"
                    >
                      <Ionicons name="checkmark-circle" size={20} color="#4CAF72" />
                      <View className="flex-1">
                        <Text className="font-bold text-foreground">
                          {item.userId === userId ? "You" : `Member ${item.userId.slice(0, 8)}`}
                        </Text>
                        <Text className="text-xs text-muted">{item.wirdDate}</Text>
                      </View>
                    </View>
                  ))
                ) : (
                  <Text className="text-sm text-muted">
                    No completions recorded for this group yet.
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
