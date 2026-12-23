import { Ionicons } from "@expo/vector-icons";
import { Link } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import {
  Avatar,
  Card,
  EmptyState,
  Pill,
  PrimaryButton,
  SearchField,
  SecondaryButton,
  SectionHeader,
} from "@/components/ui/wird-ui";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import { listFriendships, respondToFriendRequest } from "@/services/supabase/social";
import type { Friendship } from "@/types/domain";

function shortInitials(id: string) {
  return id.replace(/[^a-zA-Z0-9]/g, "").slice(0, 2).toUpperCase() || "FR";
}

export default function FriendsScreen() {
  const { session } = useAuth();
  const colors = useColors();
  const userId = session?.user?.id ?? "";
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<Friendship[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const result = await listFriendships(userId);
    if (result.error) {
      setError(result.error);
      setItems([]);
    } else {
      setItems(result.data ?? []);
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  const incoming = useMemo(
    () => items.filter((f) => f.status === "pending" && f.addresseeId === userId),
    [items, userId],
  );
  const outgoing = useMemo(
    () => items.filter((f) => f.status === "pending" && f.requesterId === userId),
    [items, userId],
  );
  const accepted = useMemo(() => {
    const list = items.filter((f) => f.status === "accepted");
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((f) => {
      const peerId = f.requesterId === userId ? f.addresseeId : f.requesterId;
      return peerId.toLowerCase().includes(q) || (f.peer?.username ?? "").toLowerCase().includes(q);
    });
  }, [items, query, userId]);

  const respond = async (id: string, status: "accepted" | "rejected") => {
    setBusyId(id);
    setError(null);
    setFeedback(null);
    const result = await respondToFriendRequest(id, status);
    setBusyId(null);
    if (result.error) {
      setError(result.error);
      return;
    }
    setFeedback(status === "accepted" ? "Friend request accepted." : "Friend request declined.");
    await load();
  };

  return (
    <AppScreen>
      <View className="gap-6">
        <View className="flex-row items-end justify-between">
          <View>
            <Text className="text-sm font-bold uppercase tracking-[2px] text-primary">
              Your circle
            </Text>
            <Text className="text-3xl font-bold text-foreground">Friends</Text>
          </View>
          <Link
            href="/friends/add"
            className="h-11 w-11 items-center justify-center rounded-full bg-primary"
          >
            <Ionicons name="person-add-outline" size={20} color="#F4F0E7" />
          </Link>
        </View>

        <SearchField value={query} onChangeText={setQuery} placeholder="Search your friends" />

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

        {loading ? (
          <View className="items-center justify-center py-8">
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : (
          <>
            {incoming.length > 0 ? (
              <View>
                <SectionHeader title="Incoming requests" action={`${incoming.length} new`} />
                <Card className="gap-4">
                  {incoming.map((request) => (
                    <View key={request.id} className="flex-row items-center gap-3">
                      <Avatar
                        initials={shortInitials(request.requesterId)}
                        color="#176B5B"
                        size={44}
                      />
                      <View className="flex-1">
                        <Text className="font-bold text-foreground">
                          {request.peer?.displayName ?? `User ${request.requesterId.slice(0, 8)}`}
                        </Text>
                        <Text className="text-xs text-muted">Pending your response</Text>
                      </View>
                      <View className="flex-row gap-2">
                        <PrimaryButton
                          title={busyId === request.id ? "…" : "Accept"}
                          compact
                          onPress={() => void respond(request.id, "accepted")}
                        />
                        <SecondaryButton
                          title="Decline"
                          compact
                          onPress={() => void respond(request.id, "rejected")}
                        />
                      </View>
                    </View>
                  ))}
                </Card>
              </View>
            ) : null}

            {outgoing.length > 0 ? (
              <View>
                <SectionHeader title="Sent requests" action={`${outgoing.length}`} />
                <Card className="gap-3">
                  {outgoing.map((request) => (
                    <View key={request.id} className="flex-row items-center gap-3">
                      <Avatar
                        initials={shortInitials(request.addresseeId)}
                        color="#647B91"
                        size={40}
                      />
                      <View className="flex-1">
                        <Text className="font-bold text-foreground">
                          {request.peer?.displayName ?? `User ${request.addresseeId.slice(0, 8)}`}
                        </Text>
                        <Text className="text-xs text-muted">Awaiting confirmation</Text>
                      </View>
                      <Pill label="Pending" tone="neutral" />
                    </View>
                  ))}
                </Card>
              </View>
            ) : null}

            <View>
              <SectionHeader title={`${accepted.length} friends`} />
              {accepted.length > 0 ? (
                accepted.map((friend) => {
                  const peerId =
                    friend.requesterId === userId ? friend.addresseeId : friend.requesterId;
                  return (
                    <View
                      key={friend.id}
                      className="mb-3 flex-row items-center gap-3 rounded-2xl border border-border bg-surface p-4"
                    >
                      <Avatar initials={shortInitials(peerId)} color="#176B5B" size={46} />
                      <View className="flex-1">
                        <Text className="font-bold text-foreground">
                          {friend.peer?.displayName ?? `User ${peerId.slice(0, 8)}`}
                        </Text>
                        <Text className="text-xs text-muted">
                          {friend.peer?.username ? `@${friend.peer.username}` : "Private circle"}
                        </Text>
                      </View>
                      <Pill label="Connected" tone="success" />
                    </View>
                  );
                })
              ) : (
                <EmptyState
                  icon="people-outline"
                  title="No friends yet"
                  description="Search by username to invite someone who helps you stay steady."
                />
              )}
            </View>
          </>
        )}

        <View className="rounded-3xl bg-primary p-5">
          <Text className="text-xl font-bold text-background">A private circle, by design.</Text>
          <Text className="mt-2 text-sm leading-5 text-background/80">
            Achievements and activity stay visible only to friends and relevant groups.
          </Text>
        </View>
      </View>
    </AppScreen>
  );
}
