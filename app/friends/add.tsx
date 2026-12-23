import { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";

import { AuthGuard } from "@/components/auth-guard";
import { AppScreen } from "@/components/ui/app-screen";
import { Avatar, EmptyState, PrimaryButton, SearchField } from "@/components/ui/wird-ui";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import { searchUsersByUsername, sendFriendRequest } from "@/services/supabase/social";
import type { PublicUserSummary } from "@/types/domain";

export default function AddFriendsScreen() {
  const { session } = useAuth();
  const colors = useColors();
  const userId = session?.user?.id ?? "";
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PublicUserSummary[]>([]);
  const [sentIds, setSentIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      const clearTimer = setTimeout(() => {
        if (!active) return;
        setResults([]);
        setLoading(false);
      }, 0);
      return () => {
        active = false;
        clearTimeout(clearTimer);
      };
    }

    const timer = setTimeout(async () => {
      if (!active) return;
      setLoading(true);
      setError(null);
      const response = await searchUsersByUsername(trimmed);
      if (!active) return;
      setLoading(false);
      if (response.error) {
        setError(response.error);
        setResults([]);
      } else {
        setResults(response.data ?? []);
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  const send = async (target: PublicUserSummary) => {
    if (!userId || sentIds.includes(target.id)) return;
    setBusyId(target.id);
    setError(null);
    setFeedback(null);
    const response = await sendFriendRequest(userId, target.id);
    setBusyId(null);
    if (response.error) {
      setError(response.error);
      return;
    }
    setSentIds((prev) => [...prev, target.id]);
    setFeedback(`Friend request sent to @${target.username}.`);
  };

  return (
    <AuthGuard>
      <AppScreen>
        <View className="gap-6">
          <View className="gap-1">
            <Text className="text-sm font-bold uppercase tracking-[2px] text-primary">
              Grow gently
            </Text>
            <Text className="text-3xl font-bold text-foreground">Add friends</Text>
            <Text className="text-sm leading-5 text-muted">
              Search by username (minimum 2 characters). Requests stay private.
            </Text>
          </View>

          <SearchField value={query} onChangeText={setQuery} placeholder="Search a username" />

          {feedback ? (
            <View className="rounded-2xl bg-success/10 p-3">
              <Text className="text-sm font-bold text-success">{feedback}</Text>
            </View>
          ) : null}

          {error ? (
            <View className="rounded-2xl bg-error/10 p-3">
              <Text className="text-sm text-error">{error}</Text>
            </View>
          ) : null}

          {loading ? (
            <View className="items-center py-6">
              <ActivityIndicator color={colors.primary} />
            </View>
          ) : query.trim().length >= 2 && results.length === 0 ? (
            <EmptyState
              icon="search-outline"
              title="No one found"
              description="Try a different username."
            />
          ) : (
            results.map((user) => {
              const initials = user.displayName.slice(0, 2).toUpperCase() || "U";
              const isSent = sentIds.includes(user.id);
              return (
                <View
                  key={user.id}
                  className="flex-row items-center gap-3 rounded-2xl border border-border bg-surface p-4"
                >
                  <Avatar initials={initials} color="#176B5B" size={46} />
                  <View className="flex-1">
                    <Text className="font-bold text-foreground">{user.displayName}</Text>
                    <Text className="text-xs text-muted">@{user.username}</Text>
                  </View>
                  <PrimaryButton
                    title={isSent ? "Sent" : busyId === user.id ? "…" : "Add"}
                    compact
                    onPress={() => void send(user)}
                  />
                </View>
              );
            })
          )}
        </View>
      </AppScreen>
    </AuthGuard>
  );
}
