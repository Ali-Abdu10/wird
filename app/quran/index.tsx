import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlatList, Modal, Pressable, Text, TextInput, View } from "react-native";

import quranData from "@/assets/quran/quran.json";
import { AuthGuard } from "@/components/auth-guard";
import { AppScreen } from "@/components/ui/app-screen";
import { IconButton, Pill, PrimaryButton } from "@/components/ui/wird-ui";
import { fontFamilies } from "@/config/fonts";
import {
  buildLocalBookmark,
  describeWirdTargetHint,
  parseLocalBookmark,
  resolveBookmarkSync,
  type LocalBookmarkRecord,
} from "@/features/quran/bookmarks";
import {
  JUZ_STARTS,
  PAGE_STARTS,
  SURAH_META,
  clampQuranPosition,
  getJuzForPosition,
  getPageForPosition,
  getPositionForJuz,
  getPositionForPage,
  normalizeArabicForSearch,
} from "@/features/quran/metadata";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import { formatWirdPlanLabel } from "@/lib/format";
import { useLocalization } from "@/lib/localization-provider";
import {
  getGroupSummary,
  getReadingBookmark,
  recordWirdCompletion,
  upsertReadingBookmark,
} from "@/services/supabase/wird";
import type { GroupSummary } from "@/types/domain";

type QuranAyah = { number: number; text: string; bismillah?: string };
type QuranSurah = { number: number; name: string; ayahs: QuranAyah[] };
type QuranDataset = {
  source: string;
  edition: string;
  version: string;
  surahs: QuranSurah[];
};
type PickerTab = "surahs" | "juz" | "pages" | "search";
type AyahSearchEntry = {
  key: string;
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  text: string;
  normalized: string;
};

const dataset = quranData as QuranDataset;
const LAST_POSITION_KEY = "wird:quran:last-position";
const BOOKMARK_KEY = "wird:quran:bookmark";
const FONT_SIZE_KEY = "wird:quran:font-size";
const MIN_FONT_SIZE = 20;
const MAX_FONT_SIZE = 38;
const DEFAULT_FONT_SIZE = 26;
const MAX_SEARCH_RESULTS = 60;

// Build normalized search index lazily on first search without altering displayed text.
let cachedSearchIndex: AyahSearchEntry[] | null = null;
function getSearchIndex(): AyahSearchEntry[] {
  if (cachedSearchIndex) return cachedSearchIndex;
  const entries: AyahSearchEntry[] = [];
  for (const surah of dataset.surahs) {
    for (const ayah of surah.ayahs) {
      entries.push({
        key: `${surah.number}:${ayah.number}`,
        surahNumber: surah.number,
        surahName: surah.name,
        ayahNumber: ayah.number,
        text: ayah.text,
        normalized: normalizeArabicForSearch(ayah.text),
      });
    }
  }
  cachedSearchIndex = entries;
  return entries;
}

export default function QuranReaderScreen() {
  const params = useLocalSearchParams<{ groupId?: string }>();
  const groupId = typeof params.groupId === "string" ? params.groupId.trim() : "";

  const colors = useColors();
  const { session } = useAuth();
  const { language, isRTL, t } = useLocalization();
  const isAr = language === "ar";
  const userId = session?.user?.id ?? "";

  const [surahNumber, setSurahNumber] = useState(1);
  const [ayahNumber, setAyahNumber] = useState(1);
  const [fontSize, setFontSize] = useState(DEFAULT_FONT_SIZE);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerTab, setPickerTab] = useState<PickerTab>("surahs");
  const [query, setQuery] = useState("");
  const [bookmark, setBookmark] = useState<LocalBookmarkRecord | null>(null);
  const [feedback, setFeedback] = useState("");
  const [groupSummary, setGroupSummary] = useState<GroupSummary | null>(null);
  const [completingWird, setCompletingWird] = useState(false);

  const listRef = useRef<FlatList<QuranAyah>>(null);
  // Explicit scroll trigger: only scrolls on restore, jump, or picker selection — never when tapping an ayah.
  const [scrollRequest, setScrollRequest] = useState<{
    surah: number;
    ayah: number;
    nonce: number;
  } | null>(null);

  const surah = dataset.surahs[surahNumber - 1];
  const currentPage = getPageForPosition(surahNumber, ayahNumber);
  const currentJuz = getJuzForPosition(surahNumber, ayahNumber);

  const requestJump = useCallback((targetSurah: number, targetAyah: number) => {
    const pos = clampQuranPosition(targetSurah, targetAyah);
    setSurahNumber(pos.surahNumber);
    setAyahNumber(pos.ayahNumber);
    setScrollRequest({ surah: pos.surahNumber, ayah: pos.ayahNumber, nonce: Date.now() });
  }, []);

  const persistPositionLocal = useCallback(
    async (nextSurah: number, nextAyah: number) => {
      const pos = clampQuranPosition(nextSurah, nextAyah);
      const record = buildLocalBookmark(pos.surahNumber, pos.ayahNumber, { synced: false });
      try {
        await AsyncStorage.setItem(LAST_POSITION_KEY, JSON.stringify(record));
      } catch {
        setFeedback(t("quran.positionError"));
      }
    },
    [t],
  );

  // Restore last reading position, font size, and offline bookmark, then reconcile with Supabase.
  useEffect(() => {
    let active = true;
    const hydrate = async () => {
      try {
        const [rawPos, rawBookmark, rawFont] = await Promise.all([
          AsyncStorage.getItem(LAST_POSITION_KEY),
          AsyncStorage.getItem(BOOKMARK_KEY),
          AsyncStorage.getItem(FONT_SIZE_KEY),
        ]);
        if (!active) return;

        if (rawFont) {
          const parsedFont = Number.parseInt(rawFont, 10);
          if (Number.isFinite(parsedFont)) {
            setFontSize(Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, parsedFont)));
          }
        }

        const localPos = parseLocalBookmark(rawPos);
        if (localPos) {
          setSurahNumber(localPos.surahNumber);
          setAyahNumber(localPos.ayahNumber);
          setScrollRequest({
            surah: localPos.surahNumber,
            ayah: localPos.ayahNumber,
            nonce: Date.now(),
          });
        }

        const localBm = parseLocalBookmark(rawBookmark);
        if (localBm) {
          setBookmark(localBm);
        }

        if (userId) {
          const remoteRes = await getReadingBookmark(userId);
          if (!active || remoteRes.error) return;
          const decision = resolveBookmarkSync(localBm, remoteRes.data);
          if (decision.action === "use_remote") {
            setBookmark(decision.bookmark);
            await AsyncStorage.setItem(BOOKMARK_KEY, JSON.stringify(decision.bookmark));
            if (!localPos) {
              setSurahNumber(decision.bookmark.surahNumber);
              setAyahNumber(decision.bookmark.ayahNumber);
              setScrollRequest({
                surah: decision.bookmark.surahNumber,
                ayah: decision.bookmark.ayahNumber,
                nonce: Date.now(),
              });
            }
          } else if (decision.action === "push_local") {
            const bm = decision.bookmark;
            const pushed = await upsertReadingBookmark({
              userId,
              surahNumber: bm.surahNumber,
              ayahNumber: bm.ayahNumber,
              surahName: bm.surahName,
              pageNumber: bm.pageNumber,
              juzNumber: bm.juzNumber,
              updatedAt: bm.updatedAt,
            });
            if (!active || pushed.error || !pushed.data) return;
            const syncedBm: LocalBookmarkRecord = { ...bm, synced: true, updatedAt: pushed.data.updatedAt };
            setBookmark(syncedBm);
            await AsyncStorage.setItem(BOOKMARK_KEY, JSON.stringify(syncedBm));
          }
        }
      } catch {
        // Offline-first: keep reading smoothly if storage or network is unavailable.
      }
    };
    void hydrate();
    return () => {
      active = false;
    };
  }, [userId]);

  // Load group context if reader was opened from a group screen.
  useEffect(() => {
    if (!groupId || !userId) return;
    let active = true;
    void getGroupSummary(groupId).then((res) => {
      if (!active || res.error || !res.data) return;
      setGroupSummary(res.data);
    });
    return () => {
      active = false;
    };
  }, [groupId, userId]);

  // Scroll only when explicitly requested (restore, jump to bookmark, or picker selection).
  useEffect(() => {
    if (!scrollRequest || scrollRequest.surah !== surahNumber) return;
    const timer = setTimeout(() => {
      listRef.current?.scrollToIndex({
        index: Math.max(0, scrollRequest.ayah - 1),
        animated: false,
        viewPosition: 0.15,
      });
    }, 150);
    return () => clearTimeout(timer);
  }, [scrollRequest, surahNumber]);

  const changeFontSize = (delta: number) => {
    setFontSize((prev) => {
      const next = Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, prev + delta));
      void AsyncStorage.setItem(FONT_SIZE_KEY, String(next)).catch(() => undefined);
      return next;
    });
  };

  // Tapping an ayah updates active highlight & saves locally WITHOUT jumping the scroll view.
  const handleSelectAyah = (nextSurah: number, nextAyah: number) => {
    setSurahNumber(nextSurah);
    setAyahNumber(nextAyah);
    setFeedback("");
    void persistPositionLocal(nextSurah, nextAyah);
  };

  const handleSaveBookmark = async () => {
    const localRecord = buildLocalBookmark(surahNumber, ayahNumber, { synced: false });
    try {
      const serialized = JSON.stringify(localRecord);
      await AsyncStorage.setItem(BOOKMARK_KEY, serialized);
      await AsyncStorage.setItem(LAST_POSITION_KEY, serialized);
      setBookmark(localRecord);
    } catch {
      setFeedback(t("quran.bookmarkError"));
      return;
    }

    if (!userId) {
      setFeedback(t("quran.bookmarkSavedLocal"));
      return;
    }

    const remoteRes = await upsertReadingBookmark({
      userId,
      surahNumber: localRecord.surahNumber,
      ayahNumber: localRecord.ayahNumber,
      surahName: localRecord.surahName,
      pageNumber: localRecord.pageNumber,
      juzNumber: localRecord.juzNumber,
      updatedAt: localRecord.updatedAt,
    });
    if (remoteRes.error) {
      setFeedback(t("quran.bookmarkSavedLocal"));
      return;
    }
    const syncedRecord: LocalBookmarkRecord = {
      ...localRecord,
      updatedAt: remoteRes.data?.updatedAt ?? localRecord.updatedAt,
      synced: true,
    };
    setBookmark(syncedRecord);
    await AsyncStorage.setItem(BOOKMARK_KEY, JSON.stringify(syncedRecord)).catch(() => undefined);
    setFeedback(t("quran.bookmarkSavedSynced"));
  };

  const jumpToPosition = (nextSurah: number, nextAyah: number) => {
    setPickerVisible(false);
    setQuery("");
    setFeedback("");
    requestJump(nextSurah, nextAyah);
    void persistPositionLocal(nextSurah, nextAyah);
  };

  const moveSurah = (direction: -1 | 1) => {
    const next = Math.min(114, Math.max(1, surahNumber + direction));
    if (next !== surahNumber) {
      requestJump(next, 1);
      void persistPositionLocal(next, 1);
    }
  };

  const handleCompleteGroupWird = async () => {
    if (!groupSummary || completingWird) return;
    setCompletingWird(true);
    setFeedback("");
    const res = await recordWirdCompletion(groupSummary.group.id);
    setCompletingWird(false);
    if (res.error) {
      setFeedback(res.error);
      return;
    }
    setFeedback(t("quran.wirdRecorded", { group: groupSummary.group.name }));
    const refreshed = await getGroupSummary(groupSummary.group.id);
    if (!refreshed.error && refreshed.data) {
      setGroupSummary(refreshed.data);
    }
  };

  const isBookmarkedHere =
    bookmark?.surahNumber === surahNumber && bookmark?.ayahNumber === ayahNumber;

  const filteredSurahs = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    if (!normalized) return SURAH_META;
    return SURAH_META.filter(
      (item) =>
        item.name.toLocaleLowerCase().includes(normalized) ||
        item.tname.toLocaleLowerCase().includes(normalized) ||
        item.ename.toLocaleLowerCase().includes(normalized) ||
        String(item.number).includes(normalized),
    );
  }, [query]);

  const juzItems = useMemo(
    () =>
      JUZ_STARTS.map(([s, a], idx) => ({
        juz: idx + 1,
        surahNumber: s,
        ayahNumber: a,
        surahName: SURAH_META[s - 1]?.name ?? "",
      })),
    [],
  );

  const pageItems = useMemo(() => {
    const trimmed = query.trim();
    const list = PAGE_STARTS.map(([s, a], idx) => ({
      page: idx + 1,
      surahNumber: s,
      ayahNumber: a,
      surahName: SURAH_META[s - 1]?.name ?? "",
    }));
    if (!trimmed) return list;
    return list.filter(
      (item) =>
        String(item.page).includes(trimmed) ||
        item.surahName.includes(trimmed),
    );
  }, [query]);

  const ayahSearchResults = useMemo(() => {
    if (pickerTab !== "search") return { total: 0, items: [] as AyahSearchEntry[] };
    const normalized = normalizeArabicForSearch(query);
    if (normalized.length < 2) return { total: 0, items: [] as AyahSearchEntry[] };
    const matches = getSearchIndex().filter((entry) => entry.normalized.includes(normalized));
    return { total: matches.length, items: matches.slice(0, MAX_SEARCH_RESULTS) };
  }, [pickerTab, query]);

  const myMember = groupSummary?.members.find((m) => m.userId === userId) ?? null;
  const activePlan = groupSummary?.activePlan ?? null;
  const bismillah = surah.ayahs[0]?.bismillah;

  const listHeader = (
    <View className="gap-4 pb-5 pt-3">
      <View
        className="items-center gap-2.5 rounded-3xl px-5 py-6"
        style={{
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: `${colors.accent}45`,
        }}
      >
        <View
          style={{ backgroundColor: `${colors.accent}1C` }}
          className="rounded-full px-3 py-1"
        >
          <Text
            style={{ color: colors.accent }}
            className="text-xs font-bold uppercase tracking-[1.2px]"
          >
            {t("quran.surahMeta", { number: surah.number, ayahs: surah.ayahs.length })}
          </Text>
        </View>
        <Text
          className="text-2xl font-bold"
          style={{ color: colors.foreground }}
        >
          {surah.name}
        </Text>
        <View className="flex-row items-center gap-2">
          <Pill label={t("quran.pageLabel", { page: currentPage })} tone="neutral" />
          <Pill label={t("quran.juzLabel", { juz: currentJuz })} tone="primary" />
        </View>
        {bismillah ? (
          <Text
            selectable
            style={{
              color: colors.primary,
              fontFamily: fontFamilies.quran,
              fontSize: Math.max(22, fontSize - 2),
              lineHeight: Math.max(46, fontSize * 2.1),
              writingDirection: "rtl",
              textAlign: "center",
            }}
          >
            {bismillah}
          </Text>
        ) : null}
      </View>
      <Text
        className="text-center text-xs leading-5"
        style={{ color: colors.muted }}
      >
        {t("quran.textNotice")}
      </Text>
    </View>
  );

  const pickerTabs: { id: PickerTab; label: string }[] = [
    { id: "surahs", label: t("quran.tabSurahs") },
    { id: "juz", label: t("quran.tabJuz") },
    { id: "pages", label: t("quran.tabPages") },
    { id: "search", label: t("quran.tabSearch") },
  ];

  return (
    <AuthGuard>
      <AppScreen scroll={false}>
        <View className="flex-1 gap-3 pb-3">
          {/* Top Bar */}
          <View className="flex-row items-center justify-between gap-3">
            <IconButton
              icon={isRTL ? "arrow-forward" : "arrow-back"}
              accessibilityLabel={t("common.back")}
              onPress={() => router.back()}
            />
            <View className="flex-1">
              <Text className="text-xs font-bold uppercase tracking-[2px] text-primary">
                {t("quran.eyebrow")}
              </Text>
              <Text className="text-xl font-bold text-foreground">
                {t("quran.title")}
              </Text>
            </View>
            <IconButton
              icon={isBookmarkedHere ? "bookmark" : "bookmark-outline"}
              filled={isBookmarkedHere}
              accessibilityLabel={t("quran.saveBookmark")}
              onPress={() => void handleSaveBookmark()}
            />
          </View>

          {/* Group Wird Context Banner */}
          {groupSummary && activePlan ? (
            <View
              style={{
                backgroundColor: `${colors.primary}10`,
                borderColor: `${colors.primary}30`,
                borderWidth: 1,
              }}
              className="gap-2 rounded-2xl p-3.5"
            >
              <View className="flex-row items-center justify-between gap-2">
                <View className="flex-1 gap-0.5">
                  <Text className="text-[11px] font-bold uppercase tracking-[1px] text-primary">
                    {t("quran.activePlanBanner", { group: groupSummary.group.name })}
                  </Text>
                  <Text className="text-sm font-bold text-foreground">
                    {formatWirdPlanLabel(activePlan, isAr)}
                    {activePlan.startReference ? ` · ${activePlan.startReference}` : ""}
                  </Text>
                  <Text className="text-xs text-muted">
                    {describeWirdTargetHint(activePlan, surahNumber, ayahNumber, isAr)}
                  </Text>
                </View>
                {myMember?.completedToday ? (
                  <Pill label={t("quran.completedToday")} tone="success" />
                ) : null}
              </View>
              {!myMember?.completedToday ? (
                <PrimaryButton
                  title={completingWird ? t("quran.completingWird") : t("quran.completeWird")}
                  icon="checkmark-circle-outline"
                  compact
                  loading={completingWird}
                  onPress={() => void handleCompleteGroupWird()}
                />
              ) : null}
            </View>
          ) : null}

          {/* Controls */}
          <View className="flex-row items-center gap-2">
            <Pressable
              accessibilityRole="button"
              onPress={() => setPickerVisible(true)}
              style={({ pressed }) => [
                {
                  minHeight: 48,
                  flex: 1,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: colors.surface,
                  paddingHorizontal: 14,
                  opacity: pressed ? 0.78 : 1,
                },
              ]}
            >
              <Text className="font-bold text-foreground" numberOfLines={1}>
                {surah.number}. {surah.name} · {t("quran.pageLabel", { page: currentPage })}
              </Text>
              <Ionicons name="chevron-down" size={18} color={colors.muted} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("quran.decreaseFont")}
              onPress={() => changeFontSize(-2)}
              style={({ pressed }) => [
                {
                  height: 48,
                  width: 46,
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: colors.surface,
                  opacity: pressed ? 0.72 : 1,
                },
              ]}
            >
              <Text className="font-bold text-foreground">A−</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("quran.increaseFont")}
              onPress={() => changeFontSize(2)}
              style={({ pressed }) => [
                {
                  height: 48,
                  width: 46,
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: colors.surface,
                  opacity: pressed ? 0.72 : 1,
                },
              ]}
            >
              <Text className="font-bold text-foreground">A+</Text>
            </Pressable>
          </View>

          {bookmark && !isBookmarkedHere ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => jumpToPosition(bookmark.surahNumber, bookmark.ayahNumber)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                borderRadius: 14,
                borderWidth: 1,
                borderColor: `${colors.accent}40`,
                backgroundColor: `${colors.accent}14`,
                paddingHorizontal: 14,
                paddingVertical: 10,
              }}
            >
              <View className="flex-row items-center gap-2">
                <Ionicons name="bookmark" size={16} color={colors.accent} />
                <Text className="text-xs font-bold text-foreground">
                  {t("quran.jumpToBookmark")}: {bookmark.surahName} ({bookmark.ayahNumber}) ·{" "}
                  {t("quran.pageLabel", { page: bookmark.pageNumber })}
                </Text>
              </View>
              <Ionicons
                name={isRTL ? "chevron-back" : "chevron-forward"}
                size={16}
                color={colors.muted}
              />
            </Pressable>
          ) : null}

          {feedback ? (
            <Text className="rounded-xl bg-primary/10 px-3.5 py-2.5 text-xs font-bold text-primary">
              {feedback}
            </Text>
          ) : null}

          <FlatList
            ref={listRef}
            key={surah.number}
            className="flex-1"
            data={surah.ayahs}
            keyExtractor={(item) => String(item.number)}
            ListHeaderComponent={listHeader}
            contentContainerStyle={{ paddingBottom: 24 }}
            showsVerticalScrollIndicator={false}
            initialNumToRender={18}
            windowSize={7}
            onScrollToIndexFailed={({ index }) => {
              setTimeout(
                () =>
                  listRef.current?.scrollToIndex({
                    index,
                    animated: false,
                    viewPosition: 0.15,
                  }),
                150,
              );
            }}
            renderItem={({ item }) => {
              const active = item.number === ayahNumber;
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${surah.name}, ${item.number}`}
                  onPress={() => handleSelectAyah(surah.number, item.number)}
                  style={({ pressed }) => [
                    {
                      marginBottom: 10,
                      borderRadius: 18,
                      paddingHorizontal: 16,
                      paddingVertical: 16,
                      backgroundColor: active ? `${colors.primary}12` : colors.surface,
                      borderWidth: 1,
                      borderColor: active ? `${colors.primary}55` : colors.border,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Text
                    selectable
                    style={{
                      color: colors.foreground,
                      fontFamily: fontFamilies.quran,
                      fontSize,
                      lineHeight: fontSize * 2.25,
                      writingDirection: "rtl",
                      textAlign: "right",
                    }}
                  >
                    {item.text}
                    <Text
                      style={{
                        color: colors.accent,
                        fontFamily: fontFamilies.sans,
                        fontSize: Math.max(14, fontSize - 7),
                        fontWeight: "700",
                      }}
                    >
                      {"  "}۞{item.number}{" "}
                    </Text>
                  </Text>
                </Pressable>
              );
            }}
            ListFooterComponent={
              <View className="mt-3 flex-row items-center justify-between gap-3">
                <Pressable
                  accessibilityRole="button"
                  disabled={surahNumber === 1}
                  onPress={() => moveSurah(-1)}
                  style={({ pressed }) => [
                    {
                      minHeight: 48,
                      flex: 1,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                      borderRadius: 16,
                      borderWidth: 1,
                      borderColor: colors.border,
                      backgroundColor: colors.surface,
                      opacity: surahNumber === 1 ? 0.35 : pressed ? 0.78 : 1,
                    },
                  ]}
                >
                  <Ionicons
                    name={isRTL ? "chevron-forward" : "chevron-back"}
                    size={18}
                    color={colors.foreground}
                  />
                  <Text className="font-bold text-foreground">
                    {t("quran.prevSurah")}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  disabled={surahNumber === 114}
                  onPress={() => moveSurah(1)}
                  style={({ pressed }) => [
                    {
                      minHeight: 48,
                      flex: 1,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                      borderRadius: 16,
                      backgroundColor: colors.primary,
                      opacity: surahNumber === 114 ? 0.35 : pressed ? 0.82 : 1,
                    },
                  ]}
                >
                  <Text style={{ color: colors.background }} className="font-bold">
                    {t("quran.nextSurah")}
                  </Text>
                  <Ionicons
                    name={isRTL ? "chevron-back" : "chevron-forward"}
                    size={18}
                    color={colors.background}
                  />
                </Pressable>
              </View>
            }
          />
          <Text className="text-center text-[11px] font-semibold text-muted">
            {t("quran.footerMeta", {
              surah: surah.number,
              ayah: ayahNumber,
              total: surah.ayahs.length,
              page: currentPage,
              juz: currentJuz,
            })}
          </Text>
        </View>

        {/* Quran Navigation & Search Modal */}
        <Modal
          visible={pickerVisible}
          animationType="slide"
          onRequestClose={() => setPickerVisible(false)}
        >
          <View
            className="flex-1 px-5 pb-5 pt-14"
            style={{
              backgroundColor: colors.background,
              direction: isRTL ? "rtl" : "ltr",
            }}
          >
            <View className="mb-4 flex-row items-center justify-between">
              <Text className="text-2xl font-bold text-foreground">
                {t("quran.choosePosition")}
              </Text>
              <IconButton
                icon="close"
                accessibilityLabel={t("common.close")}
                onPress={() => setPickerVisible(false)}
              />
            </View>

            {/* Tabs */}
            <View
              style={{ backgroundColor: colors.surfaceMuted }}
              className="mb-4 flex-row gap-1 rounded-2xl p-1"
            >
              {pickerTabs.map((tab) => {
                const active = pickerTab === tab.id;
                return (
                  <Pressable
                    key={tab.id}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      setPickerTab(tab.id);
                      setQuery("");
                    }}
                    style={{
                      flex: 1,
                      minHeight: 38,
                      borderRadius: 12,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: active ? colors.primary : "transparent",
                    }}
                  >
                    <Text
                      style={{
                        color: active ? colors.background : colors.foreground,
                        fontSize: 13,
                        fontWeight: "700",
                      }}
                    >
                      {tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {pickerTab !== "juz" ? (
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={
                  pickerTab === "search"
                    ? t("quran.searchAyahPlaceholder")
                    : pickerTab === "pages"
                      ? isAr
                        ? "أدخل رقم الصفحة (1–604)"
                        : "Enter page number (1–604)"
                      : t("quran.searchSurahPlaceholder")
                }
                placeholderTextColor={colors.muted}
                keyboardType={pickerTab === "pages" ? "number-pad" : "default"}
                className="mb-4 min-h-12 rounded-2xl border border-border bg-surface px-4 text-base text-foreground"
                autoCorrect={false}
              />
            ) : null}

            {pickerTab === "surahs" ? (
              <FlatList
                data={filteredSurahs}
                keyExtractor={(item) => String(item.number)}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => jumpToPosition(item.number, 1)}
                    style={({ pressed }) => [
                      {
                        marginBottom: 8,
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        borderRadius: 16,
                        borderWidth: 1,
                        borderColor: item.number === surahNumber ? colors.primary : colors.border,
                        backgroundColor:
                          item.number === surahNumber ? `${colors.primary}10` : colors.surface,
                        paddingHorizontal: 16,
                        paddingVertical: 14,
                        opacity: pressed ? 0.8 : 1,
                      },
                    ]}
                  >
                    <View className="flex-row items-center gap-3">
                      <View
                        style={{ backgroundColor: `${colors.primary}16` }}
                        className="h-9 w-9 items-center justify-center rounded-xl"
                      >
                        <Text className="font-bold text-primary">{item.number}</Text>
                      </View>
                      <View>
                        <Text className="font-bold text-foreground">{item.name}</Text>
                        <Text className="text-[11px] text-muted">{item.tname}</Text>
                      </View>
                    </View>
                    <Text className="text-xs text-muted">
                      {t("quran.ayahCount", { count: item.ayahs })}
                    </Text>
                  </Pressable>
                )}
                ListEmptyComponent={
                  <Text className="py-8 text-center text-muted">{t("quran.noSurahFound")}</Text>
                }
              />
            ) : null}

            {pickerTab === "juz" ? (
              <FlatList
                data={juzItems}
                keyExtractor={(item) => String(item.juz)}
                renderItem={({ item }) => (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      const pos = getPositionForJuz(item.juz);
                      jumpToPosition(pos.surahNumber, pos.ayahNumber);
                    }}
                    style={({ pressed }) => [
                      {
                        marginBottom: 8,
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        borderRadius: 16,
                        borderWidth: 1,
                        borderColor: item.juz === currentJuz ? colors.primary : colors.border,
                        backgroundColor:
                          item.juz === currentJuz ? `${colors.primary}10` : colors.surface,
                        paddingHorizontal: 16,
                        paddingVertical: 14,
                        opacity: pressed ? 0.8 : 1,
                      },
                    ]}
                  >
                    <Text className="font-bold text-foreground">
                      {t("quran.juzLabel", { juz: item.juz })}
                    </Text>
                    <Text className="text-xs text-muted">
                      {item.surahName} · {item.ayahNumber}
                    </Text>
                  </Pressable>
                )}
              />
            ) : null}

            {pickerTab === "pages" ? (
              <FlatList
                data={pageItems}
                keyExtractor={(item) => String(item.page)}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      const pos = getPositionForPage(item.page);
                      jumpToPosition(pos.surahNumber, pos.ayahNumber);
                    }}
                    style={({ pressed }) => [
                      {
                        marginBottom: 8,
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        borderRadius: 16,
                        borderWidth: 1,
                        borderColor: item.page === currentPage ? colors.primary : colors.border,
                        backgroundColor:
                          item.page === currentPage ? `${colors.primary}10` : colors.surface,
                        paddingHorizontal: 16,
                        paddingVertical: 12,
                        opacity: pressed ? 0.8 : 1,
                      },
                    ]}
                  >
                    <Text className="font-bold text-foreground">
                      {t("quran.pageLabel", { page: item.page })}
                    </Text>
                    <Text className="text-xs text-muted">
                      {item.surahName} · {item.ayahNumber}
                    </Text>
                  </Pressable>
                )}
              />
            ) : null}

            {pickerTab === "search" ? (
              <FlatList
                data={ayahSearchResults.items}
                keyExtractor={(item) => item.key}
                keyboardShouldPersistTaps="handled"
                ListHeaderComponent={
                  normalizeArabicForSearch(query).length >= 2 && ayahSearchResults.total > 0 ? (
                    <Text className="mb-3 text-xs font-bold text-muted">
                      {t("quran.searchResultsCount", {
                        count: ayahSearchResults.total,
                        shown: ayahSearchResults.items.length,
                      })}
                    </Text>
                  ) : undefined
                }
                renderItem={({ item }) => (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => jumpToPosition(item.surahNumber, item.ayahNumber)}
                    style={({ pressed }) => [
                      {
                        marginBottom: 10,
                        borderRadius: 16,
                        borderWidth: 1,
                        borderColor: colors.border,
                        backgroundColor: colors.surface,
                        paddingHorizontal: 14,
                        paddingVertical: 12,
                        gap: 6,
                        opacity: pressed ? 0.8 : 1,
                      },
                    ]}
                  >
                    <Text className="text-xs font-bold text-primary">
                      {item.surahName} · {item.ayahNumber}
                    </Text>
                    <Text
                      style={{
                        color: colors.foreground,
                        fontFamily: fontFamilies.quran,
                        fontSize: 19,
                        lineHeight: 38,
                        writingDirection: "rtl",
                        textAlign: "right",
                      }}
                      numberOfLines={2}
                    >
                      {item.text}
                    </Text>
                  </Pressable>
                )}
                ListEmptyComponent={
                  <Text className="py-8 text-center text-sm text-muted">
                    {normalizeArabicForSearch(query).length < 2
                      ? t("quran.searchHint")
                      : t("quran.noAyahFound")}
                  </Text>
                }
              />
            ) : null}
          </View>
        </Modal>
      </AppScreen>
    </AuthGuard>
  );
}
