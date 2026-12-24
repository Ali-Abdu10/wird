import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import {
  Avatar,
  Card,
  EmptyState,
  IconButton,
  Pill,
  PrimaryButton,
  SearchField,
  SecondaryButton,
  SectionHeader,
  Skeleton,
} from "@/components/ui/wird-ui";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import { useLocalization } from "@/lib/localization-provider";
import { cancelFriendRequest, listFriendships, removeFriend, respondToFriendRequest } from "@/services/supabase/social";
import type { Friendship } from "@/types/domain";

function shortInitials(id: string, displayName?: string | null) {
  const parts = (displayName ?? "").trim().split(/\\s+/).filter(Boolean);
  const initials = parts.length > 1
    ? parts.slice(0, 2).map((part) => Array.from(part)[0] ?? "").join("")
    : Array.from(parts[0] ?? "").slice(0, 2).join("");
  return initials.toUpperCase() || id.replace(/[^a-zA-Z0-9]/g, "").slice(0, 2).toUpperCase() || "FR";
}

export default function FriendsScreen() {
  const { session } = useAuth();
  const { language } = useLocalization();
  const isAr = language === "ar";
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

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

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
      return (
        peerId.toLowerCase().includes(q) ||
        (f.peer?.username ?? "").toLowerCase().includes(q) ||
        (f.peer?.displayName ?? "").toLowerCase().includes(q)
      );
    });
  }, [items, query, userId]);

  const removeRelationship = async (id: string, kind: "request" | "friend") => {
    setBusyId(id);
    setError(null);
    setFeedback(null);
    const result = kind === "request" ? await cancelFriendRequest(id) : await removeFriend(id);
    setBusyId(null);
    if (result.error) {
      setError(result.error);
      return;
    }
    setFeedback(
      kind === "request"
        ? isAr ? "تم إلغاء طلب الصداقة." : "Friend request cancelled."
        : isAr ? "تمت إزالة الصديق." : "Friend removed.",
    );
    await load();
  };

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
    setFeedback(
      status === "accepted"
        ? isAr
          ? "تم قبول طلب الصداقة."
          : "Friend request accepted."
        : isAr
          ? "تم رفض طلب الصداقة."
          : "Friend request declined.",
    );
    await load();
  };

  return (
    <AppScreen>
      <View className="gap-6">
        {/* Header */}
        <View className="flex-row items-end justify-between gap-4">
          <View className="flex-1 gap-1">
            <Text className="text-xs font-bold uppercase tracking-[2px] text-primary">
              {isAr ? "دائرتك الخاصة" : "Your circle"}
            </Text>
            <Text className="text-3xl font-bold text-foreground">
              {isAr ? "الأصدقاء" : "Friends"}
            </Text>
          </View>
          <IconButton
            icon="person-add-outline"
            filled
            accessibilityLabel={isAr ? "إضافة صديق" : "Add friend"}
            onPress={() => router.push("/friends/add" as never)}
          />
        </View>

        <SearchField
          value={query}
          onChangeText={setQuery}
          placeholder={isAr ? "ابحث في أصدقائك" : "Search your friends"}
        />

        {feedback ? (
          <View className="flex-row items-center gap-2 rounded-2xl bg-success/10 p-3.5">
            <Ionicons name="checkmark-circle" size={18} color={colors.success} />
            <Text className="flex-1 text-sm font-bold text-success">{feedback}</Text>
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
          <View className="gap-3">
            <Skeleton height={18} width="35%" />
            <Card className="gap-3 p-4">
              <View className="flex-row items-center gap-3">
                <Skeleton height={46} width={46} borderRadius={23} />
                <View className="flex-1 gap-2">
                  <Skeleton height={16} width="50%" />
                  <Skeleton height={12} width="35%" />
                </View>
              </View>
            </Card>
          </View>
        ) : (
          <>
            {incoming.length > 0 ? (
              <View>
                <SectionHeader
                  title={isAr ? "طلبات واردة" : "Incoming requests"}
                  action={isAr ? `${incoming.length} جديد` : `${incoming.length} new`}
                />
                <Card variant="elevated" className="gap-4 p-4">
                  {incoming.map((request, idx) => (
                    <View
                      key={request.id}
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
                          initials={shortInitials(request.requesterId, request.peer?.displayName)}
                          color={colors.primary}
                          size={44}
                          imageUrl={request.peer?.avatarUrl}
                        />
                        <View className="flex-1">
                          <Text className="font-bold text-foreground">
                            {request.peer?.displayName ??
                              (isAr
                                ? `مستخدم ${request.requesterId.slice(0, 8)}`
                                : `User ${request.requesterId.slice(0, 8)}`)}
                          </Text>
                          <Text className="text-xs text-muted">
                            {isAr ? "بانتظار ردّك" : "Pending your response"}
                          </Text>
                        </View>
                      </View>
                      <View className="flex-row gap-2">
                        <View className="flex-1">
                          <PrimaryButton
                            title={isAr ? "قبول" : "Accept"}
                            compact
                            loading={busyId === request.id}
                            disabled={busyId === request.id}
                            onPress={() => void respond(request.id, "accepted")}
                          />
                        </View>
                        <View className="flex-1">
                          <SecondaryButton
                            title={isAr ? "رفض" : "Decline"}
                            compact
                            disabled={busyId === request.id}
                            onPress={() => void respond(request.id, "rejected")}
                          />
                        </View>
                      </View>
                    </View>
                  ))}
                </Card>
              </View>
            ) : null}

            {outgoing.length > 0 ? (
              <View>
                <SectionHeader
                  title={isAr ? "طلبات مرسلة" : "Sent requests"}
                  action={`${outgoing.length}`}
                />
                <Card className="gap-3 p-4">
                  {outgoing.map((request, idx) => (
                    <View
                      key={request.id}
                      style={
                        idx > 0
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
                        initials={shortInitials(request.addresseeId, request.peer?.displayName)}
                        color={colors.accent}
                        size={40}
                        imageUrl={request.peer?.avatarUrl}
                      />
                      <View className="flex-1">
                        <Text className="font-bold text-foreground">
                          {request.peer?.displayName ??
                            (isAr
                              ? `مستخدم ${request.addresseeId.slice(0, 8)}`
                              : `User ${request.addresseeId.slice(0, 8)}`)}
                        </Text>
                        <Text className="text-xs text-muted">
                          {isAr ? "بانتظار القبول" : "Awaiting confirmation"}
                        </Text>
                      </View>
                      <View className="items-end gap-2">
                        <Pill label={isAr ? "معلّق" : "Pending"} tone="accent" />
                        <SecondaryButton
                          title={isAr ? "إلغاء" : "Cancel"}
                          compact
                          disabled={busyId === request.id}
                          loading={busyId === request.id}
                          onPress={() => void removeRelationship(request.id, "request")}
                        />
                      </View>
                    </View>
                  ))}
                </Card>
              </View>
            ) : null}

            <View>
              <SectionHeader
                title={isAr ? `${accepted.length} أصدقاء` : `${accepted.length} friends`}
              />
              {accepted.length > 0 ? (
                accepted.map((friend) => {
                  const peerId =
                    friend.requesterId === userId ? friend.addresseeId : friend.requesterId;
                  return (
                    <Card key={friend.id} className="mb-3 p-4">
                      <View className="flex-row items-center gap-3">
                        <Avatar
                          initials={shortInitials(peerId, friend.peer?.displayName)}
                          color={colors.primary}
                          size={46}
                          imageUrl={friend.peer?.avatarUrl}
                        />
                        <View className="flex-1 gap-0.5">
                          <Text className="font-bold text-foreground">
                            {friend.peer?.displayName ??
                              (isAr
                                ? `مستخدم ${peerId.slice(0, 8)}`
                                : `User ${peerId.slice(0, 8)}`)}
                          </Text>
                          <Text className="text-xs text-muted">
                            {friend.peer?.username
                              ? `@${friend.peer.username}`
                              : isAr
                                ? "دائرة خاصة"
                                : "Private circle"}
                          </Text>
                        </View>
                        <View className="items-end gap-2">
                          <Pill label={isAr ? "متصل" : "Connected"} tone="success" />
                          <SecondaryButton
                            title={isAr ? "إزالة" : "Remove"}
                            compact
                            disabled={busyId === friend.id}
                            loading={busyId === friend.id}
                            onPress={() => void removeRelationship(friend.id, "friend")}
                          />
                        </View>
                      </View>
                    </Card>
                  );
                })
              ) : (
                <EmptyState
                  icon="people-outline"
                  title={isAr ? "لا يوجد أصدقاء بعد" : "No friends yet"}
                  description={
                    isAr
                      ? "ابحث باسم المستخدم لدعوة من يعينك على المواظبة."
                      : "Search by username to invite someone who helps you stay steady."
                  }
                />
              )}
            </View>
          </>
        )}

        {/* Privacy Banner */}
        <View
          style={{ backgroundColor: colors.primary }}
          className="rounded-3xl p-5"
        >
          <View className="flex-row items-center gap-2.5">
            <Ionicons name="shield-checkmark-outline" size={20} color={colors.accent} />
            <Text style={{ color: colors.background }} className="text-lg font-bold">
              {isAr ? "دائرة خاصة، بالتصميم." : "A private circle, by design."}
            </Text>
          </View>
          <Text
            style={{ color: colors.background, opacity: 0.85 }}
            className="mt-2 text-sm leading-6"
          >
            {isAr
              ? "إنجازاتك ونشاطك تظل مرئية فقط لأصدقائك ومجموعاتك ذات الصلة."
              : "Achievements and activity stay visible only to friends and relevant groups."}
          </Text>
        </View>
      </View>
    </AppScreen>
  );
}
