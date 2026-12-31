import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Text, View } from "react-native";

import {
  Avatar,
  Badge,
  Card,
  Divider,
  EmptyState,
  FeedbackBanner,
  PrimaryButton,
  Screen,
  ScreenHeader,
  SearchInput,
  SecondaryButton,
  SectionHeader,
  Skeleton,
} from "@/components/ui";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import { shortInitials } from "@/lib/format";
import { useLocalization } from "@/lib/localization-provider";
import {
  cancelFriendRequest,
  listFriendships,
  removeFriend,
  respondToFriendRequest,
} from "@/services/supabase/social";
import { spacing, typography } from "@/theme";
import type { Friendship } from "@/types/domain";

export default function FriendsScreen() {
  const { session } = useAuth();
  const { language, isRTL } = useLocalization();
  const isAr = language === "ar";
  const colors = useColors();
  const userId = session?.user?.id ?? "";
  const textAlign = isRTL ? "right" : "left";
  const writingDirection = isRTL ? "rtl" : "ltr";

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
    <Screen keyboardAvoiding>
      <View style={{ gap: spacing.xxl }}>
        <ScreenHeader
          eyebrow={isAr ? "دائرتك الخاصة" : "Your circle"}
          title={isAr ? "الأصدقاء" : "Friends"}
          actionIcon="person-add-outline"
          actionVariant="filled"
          actionLabel={isAr ? "إضافة صديق" : "Add friend"}
          onAction={() => router.push("/friends/add" as never)}
        />

        <SearchInput
          value={query}
          onChangeText={setQuery}
          placeholder={isAr ? "ابحث في أصدقائك" : "Search your friends"}
        />

        {feedback ? <FeedbackBanner message={feedback} tone="success" /> : null}

        {error ? (
          <FeedbackBanner
            message={error}
            tone="error"
            actionLabel={isAr ? "إعادة المحاولة" : "Retry"}
            onAction={() => void load()}
          />
        ) : null}

        {loading ? (
          <View style={{ gap: spacing.md }}>
            <Skeleton height={18} width="35%" />
            <Card>
              <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                <Skeleton height={44} width={44} borderRadius={22} />
                <View style={{ flex: 1, gap: spacing.sm }}>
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
                  meta={isAr ? `${incoming.length} جديد` : `${incoming.length} new`}
                />
                <Card style={{ gap: spacing.lg }}>
                  {incoming.map((request, idx) => (
                    <View key={request.id} style={{ gap: spacing.md }}>
                      {idx > 0 ? <Divider /> : null}
                      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                        <Avatar
                          initials={shortInitials(request.requesterId, request.peer?.displayName)}
                          tone="primary"
                          size={44}
                          imageUrl={request.peer?.avatarUrl}
                        />
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text style={[typography.bodyStrong, { color: colors.textPrimary, textAlign, writingDirection }]}>
                            {request.peer?.displayName ??
                              (isAr
                                ? `مستخدم ${request.requesterId.slice(0, 8)}`
                                : `User ${request.requesterId.slice(0, 8)}`)}
                          </Text>
                          <Text style={[typography.caption, { color: colors.textSecondary, textAlign, writingDirection }]}>
                            {isAr ? "بانتظار ردّك" : "Pending your response"}
                          </Text>
                        </View>
                      </View>
                      <View style={{ flexDirection: "row", gap: spacing.md }}>
                        <View style={{ flex: 1 }}>
                          <PrimaryButton
                            title={isAr ? "قبول" : "Accept"}
                            loading={busyId === request.id}
                            disabled={busyId === request.id}
                            onPress={() => void respond(request.id, "accepted")}
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <SecondaryButton
                            title={isAr ? "رفض" : "Decline"}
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
                  meta={`${outgoing.length}`}
                />
                <Card style={{ gap: spacing.lg }}>
                  {outgoing.map((request, idx) => (
                    <View key={request.id} style={{ gap: spacing.md }}>
                      {idx > 0 ? <Divider /> : null}
                      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                        <Avatar
                          initials={shortInitials(request.addresseeId, request.peer?.displayName)}
                          tone="brass"
                          size={44}
                          imageUrl={request.peer?.avatarUrl}
                        />
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text style={[typography.bodyStrong, { color: colors.textPrimary, textAlign, writingDirection }]}>
                            {request.peer?.displayName ??
                              (isAr
                                ? `مستخدم ${request.addresseeId.slice(0, 8)}`
                                : `User ${request.addresseeId.slice(0, 8)}`)}
                          </Text>
                          <Text style={[typography.caption, { color: colors.textSecondary, textAlign, writingDirection }]}>
                            {isAr ? "بانتظار القبول" : "Awaiting confirmation"}
                          </Text>
                        </View>
                        <Badge label={isAr ? "معلّق" : "Pending"} tone="warning" dot />
                      </View>
                      <SecondaryButton
                        title={isAr ? "إلغاء" : "Cancel"}
                        disabled={busyId === request.id}
                        loading={busyId === request.id}
                        onPress={() => void removeRelationship(request.id, "request")}
                      />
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
                <View style={{ gap: spacing.md }}>
                  {accepted.map((friend) => {
                    const peerId =
                      friend.requesterId === userId ? friend.addresseeId : friend.requesterId;
                    return (
                      <Card key={friend.id} style={{ gap: spacing.md }}>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                          <Avatar
                            initials={shortInitials(peerId, friend.peer?.displayName)}
                            tone="primary"
                            size={44}
                            imageUrl={friend.peer?.avatarUrl}
                          />
                          <View style={{ flex: 1, gap: 2 }}>
                            <Text style={[typography.bodyStrong, { color: colors.textPrimary, textAlign, writingDirection }]}>
                              {friend.peer?.displayName ??
                                (isAr
                                  ? `مستخدم ${peerId.slice(0, 8)}`
                                  : `User ${peerId.slice(0, 8)}`)}
                            </Text>
                            <Text style={[typography.caption, { color: colors.textSecondary, textAlign, writingDirection }]}>
                              {friend.peer?.username
                                ? `@${friend.peer.username}`
                                : isAr
                                  ? "دائرة خاصة"
                                  : "Private circle"}
                            </Text>
                          </View>
                          <Badge label={isAr ? "متصل" : "Connected"} tone="success" />
                        </View>
                        <SecondaryButton
                          title={isAr ? "إزالة" : "Remove"}
                          disabled={busyId === friend.id}
                          loading={busyId === friend.id}
                          onPress={() => void removeRelationship(friend.id, "friend")}
                        />
                      </Card>
                    );
                  })}
                </View>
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

        <Card variant="subtle" style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm + 2 }}>
            <Ionicons name="shield-checkmark-outline" size={20} color={colors.primaryText} />
            <Text style={[typography.cardTitle, { color: colors.textPrimary, textAlign, writingDirection }]}>
              {isAr ? "دائرة خاصة، بالتصميم." : "A private circle, by design."}
            </Text>
          </View>
          <Text style={[typography.caption, { color: colors.textSecondary, textAlign, writingDirection }]}>
            {isAr
              ? "إنجازاتك ونشاطك تظل مرئية فقط لأصدقائك ومجموعاتك ذات الصلة."
              : "Achievements and activity stay visible only to friends and relevant groups."}
          </Text>
        </Card>
      </View>
    </Screen>
  );
}
