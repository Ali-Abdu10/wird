import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { Link } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";

import quranData from "@/assets/quran/quran.json";
import { AuthGuard } from "@/components/auth-guard";
import {
  AppModal,
  Badge,
  Card,
  Divider,
  EmptyState,
  FeedbackBanner,
  ListItem,
  Screen,
  ScreenHeader,
  SearchInput,
} from "@/components/ui";
import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";
import { radii, sizing, spacing, typography } from "@/theme";

type QuranAyah = { number: number; text: string; bismillah?: string };
type QuranSurah = { number: number; name: string; ayahs: QuranAyah[] };
type QuranDataset = {
  source: string;
  edition: string;
  version: string;
  surahs: QuranSurah[];
};

const dataset = quranData as QuranDataset;
const LAST_POSITION_KEY = "wird:quran:last-position";
const BOOKMARK_KEY = "wird:quran:bookmark";

export default function QuranReaderScreen() {
  const colors = useColors();
  const { language, isRTL } = useLocalization();
  const isAr = language === "ar";

  const [surahNumber, setSurahNumber] = useState(1);
  const [ayahNumber, setAyahNumber] = useState(1);
  const [fontSize, setFontSize] = useState(27);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [query, setQuery] = useState("");
  const [bookmarked, setBookmarked] = useState(false);
  const [feedback, setFeedback] = useState("");
  const listRef = useRef<FlatList<QuranAyah>>(null);

  const surah = dataset.surahs[surahNumber - 1];
  const filteredSurahs = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    if (!normalized) return dataset.surahs;
    return dataset.surahs.filter(
      (item) =>
        item.name.toLocaleLowerCase().includes(normalized) ||
        String(item.number).includes(normalized),
    );
  }, [query]);

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(LAST_POSITION_KEY)
      .then((raw) => {
        if (!active || !raw) return;
        const saved = JSON.parse(raw) as {
          surahNumber?: number;
          ayahNumber?: number;
        };
        if (
          saved.surahNumber &&
          saved.surahNumber >= 1 &&
          saved.surahNumber <= 114
        ) {
          setSurahNumber(saved.surahNumber);
          const maxAyah = dataset.surahs[saved.surahNumber - 1]?.ayahs.length ?? 1;
          setAyahNumber(Math.min(Math.max(saved.ayahNumber ?? 1, 1), maxAyah));
        }
      })
      .catch(() => undefined);
    void AsyncStorage.getItem(BOOKMARK_KEY)
      .then((raw) => {
        if (active && raw) setBookmarked(true);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const savePosition = async (nextSurah: number, nextAyah: number) => {
    setSurahNumber(nextSurah);
    setAyahNumber(nextAyah);
    setFeedback("");
    try {
      await AsyncStorage.setItem(
        LAST_POSITION_KEY,
        JSON.stringify({
          surahNumber: nextSurah,
          ayahNumber: nextAyah,
        }),
      );
    } catch {
      setFeedback(
        isAr
          ? "تعذّر حفظ موضع القراءة على هذا الجهاز."
          : "Could not save your reading position on this device.",
      );
    }
  };

  const saveBookmark = async () => {
    try {
      const position = JSON.stringify({ surahNumber, ayahNumber });
      await AsyncStorage.setItem(BOOKMARK_KEY, position);
      await AsyncStorage.setItem(LAST_POSITION_KEY, position);
      setBookmarked(true);
      setFeedback(
        isAr
          ? "تم حفظ العلامة المرجعية على هذا الجهاز."
          : "Bookmark saved on this device.",
      );
    } catch {
      setFeedback(
        isAr
          ? "تعذّر حفظ العلامة المرجعية على هذا الجهاز."
          : "Could not save the bookmark on this device.",
      );
    }
  };

  const selectSurah = (number: number) => {
    setPickerVisible(false);
    setQuery("");
    void savePosition(number, 1);
  };

  const moveSurah = (direction: -1 | 1) => {
    const next = Math.min(114, Math.max(1, surahNumber + direction));
    if (next !== surahNumber) void savePosition(next, 1);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      listRef.current?.scrollToIndex({
        index: Math.max(0, ayahNumber - 1),
        animated: false,
        viewPosition: 0.15,
      });
    }, 150);
    return () => clearTimeout(timer);
  }, [surahNumber, ayahNumber]);

  const bismillah = surah.ayahs[0]?.bismillah;
  const listHeader = (
    <View style={{ gap: spacing.lg, paddingBottom: spacing.xl, paddingTop: spacing.md }}>
      <Card
        style={{
          alignItems: "center",
          gap: spacing.sm + 2,
          paddingVertical: spacing.xxl,
          borderColor: colors.border,
        }}
      >
        <Badge
          tone="warning"
          dot
          label={
            isAr
              ? `سورة رقم ${surah.number} · ${surah.ayahs.length} آية`
              : `Surah ${surah.number} · ${surah.ayahs.length} Ayahs`
          }
        />
        <Text style={[typography.screenTitle, { color: colors.textPrimary }]}>
          {surah.name}
        </Text>
        {bismillah ? (
          <Text
            selectable
            style={{
              color: colors.primaryText,
              fontSize: Math.max(22, fontSize - 2),
              lineHeight: Math.max(38, fontSize * 1.75),
              writingDirection: "rtl",
              textAlign: "center",
            }}
          >
            {bismillah}
          </Text>
        ) : null}
      </Card>
      <Text
        style={[
          typography.caption,
          { textAlign: "center", color: colors.textSecondary },
        ]}
      >
        {isAr
          ? "النص العثماني (تنزيل) · متاح بدون إنترنت · معروض كما ورد تماماً"
          : "Tanzil Uthmani text · Available offline · Text is displayed exactly as supplied"}
      </Text>
    </View>
  );

  return (
    <AuthGuard>
      <Screen scroll={false}>
        <View style={{ flex: 1, gap: spacing.md, paddingBottom: spacing.md }}>
          <ScreenHeader
            showBack
            eyebrow={isAr ? "المصحف بدون إنترنت" : "Offline Quran"}
            title={isAr ? "قارئ القرآن" : "Quran reader"}
            actionIcon={bookmarked ? "bookmark" : "bookmark-outline"}
            actionVariant={bookmarked ? "filled" : "surface"}
            actionLabel={
              isAr ? "حفظ العلامة المرجعية" : "Save reading bookmark"
            }
            onAction={() => void saveBookmark()}
          />

          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setPickerVisible(true)}
              style={({ pressed }) => ({
                height: sizing.inputHeight,
                flex: 1,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                borderRadius: sizing.controlRadius,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: pressed ? colors.surfaceSecondary : colors.surface,
                paddingHorizontal: sizing.controlPaddingX,
              })}
            >
              <Text style={[typography.bodyStrong, { color: colors.textPrimary }]}>
                {surah.number}. {surah.name}
              </Text>
              <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isAr ? "تصغير الخط" : "Decrease font size"}
              onPress={() => setFontSize((size) => Math.max(20, size - 2))}
              style={({ pressed }) => ({
                height: sizing.iconButtonSize,
                width: sizing.iconButtonSize,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: sizing.controlRadius,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: pressed ? colors.surfaceSecondary : colors.surface,
              })}
            >
              <Text style={[typography.label, { color: colors.textPrimary }]}>A−</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isAr ? "تكبير الخط" : "Increase font size"}
              onPress={() => setFontSize((size) => Math.min(38, size + 2))}
              style={({ pressed }) => ({
                height: sizing.iconButtonSize,
                width: sizing.iconButtonSize,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: sizing.controlRadius,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: pressed ? colors.surfaceSecondary : colors.surface,
              })}
            >
              <Text style={[typography.label, { color: colors.textPrimary }]}>A+</Text>
            </Pressable>
          </View>

          <Link href="/quran/mushaf-poc" asChild>
            <Pressable
              accessibilityRole="button"
              style={({ pressed }) => ({
                minHeight: sizing.buttonHeight,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: spacing.sm,
                borderRadius: sizing.controlRadius,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: pressed ? colors.surfaceSecondary : colors.surface,
                opacity: pressed ? 0.82 : 1,
              })}
            >
              <Ionicons name="book-outline" size={18} color={colors.primaryText} />
              <Text style={[typography.button, { color: colors.primaryText }]}>
                {isAr ? "معاينة صفحة المصحف (تجريبي)" : "Preview Mushaf page (PoC)"}
              </Text>
            </Pressable>
          </Link>

          {feedback ? <FeedbackBanner message={feedback} tone="info" /> : null}

          <FlatList
            ref={listRef}
            key={surah.number}
            style={{ flex: 1 }}
            data={surah.ayahs}
            keyExtractor={(item) => String(item.number)}
            ListHeaderComponent={listHeader}
            contentContainerStyle={{ paddingBottom: spacing.xxl }}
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
                  accessibilityLabel={`Surah ${surah.name}, Ayah ${item.number}`}
                  onPress={() => void savePosition(surah.number, item.number)}
                  style={({ pressed }) => ({
                    marginBottom: spacing.sm + 2,
                    borderRadius: sizing.cardRadius,
                    paddingHorizontal: spacing.lg,
                    paddingVertical: spacing.lg,
                    backgroundColor: active ? colors.primarySoft : colors.surface,
                    borderWidth: 1,
                    borderColor: active ? colors.primaryText : colors.border,
                    opacity: pressed ? 0.85 : 1,
                  })}
                >
                  <Text
                    selectable
                    style={{
                      color: colors.textPrimary,
                      fontSize,
                      lineHeight: fontSize * 2,
                      writingDirection: "rtl",
                      textAlign: "right",
                    }}
                  >
                    {item.text}
                    <Text
                      style={{
                        color: colors.warning,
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
              <View style={{ marginTop: spacing.md, flexDirection: "row", gap: spacing.md }}>
                <Pressable
                  accessibilityRole="button"
                  disabled={surahNumber === 1}
                  onPress={() => moveSurah(-1)}
                  style={({ pressed }) => ({
                    height: sizing.buttonHeight,
                    flex: 1,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: spacing.sm,
                    borderRadius: sizing.controlRadius,
                    borderWidth: 1,
                    borderColor: colors.border,
                    backgroundColor: pressed ? colors.surfaceSecondary : colors.surface,
                    opacity: surahNumber === 1 ? 0.4 : 1,
                  })}
                >
                  <Ionicons
                    name={isRTL ? "chevron-forward" : "chevron-back"}
                    size={18}
                    color={colors.primaryText}
                  />
                  <Text style={[typography.button, { color: colors.primaryText }]}>
                    {isAr ? "السورة السابقة" : "Previous surah"}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  disabled={surahNumber === 114}
                  onPress={() => moveSurah(1)}
                  style={({ pressed }) => ({
                    height: sizing.buttonHeight,
                    flex: 1,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: spacing.sm,
                    borderRadius: sizing.controlRadius,
                    backgroundColor: colors.primary,
                    opacity: surahNumber === 114 ? 0.4 : pressed ? 0.84 : 1,
                  })}
                >
                  <Text style={[typography.button, { color: colors.onPrimary }]}>
                    {isAr ? "السورة التالية" : "Next surah"}
                  </Text>
                  <Ionicons
                    name={isRTL ? "chevron-back" : "chevron-forward"}
                    size={18}
                    color={colors.onPrimary}
                  />
                </Pressable>
              </View>
            }
          />
          <Text
            style={[
              typography.tabLabel,
              { textAlign: "center", color: colors.textSecondary },
            ]}
          >
            {isAr
              ? `سورة ${surah.number} / 114 · آية ${ayahNumber} / ${surah.ayahs.length}`
              : `${surah.number} / 114 · Ayah ${ayahNumber} / ${surah.ayahs.length}`}
          </Text>
        </View>

        <AppModal
          visible={pickerVisible}
          onClose={() => setPickerVisible(false)}
          presentation="sheet"
          title={isAr ? "اختر سورة" : "Choose a surah"}
          maxHeight="85%"
        >
          <SearchInput
            value={query}
            onChangeText={setQuery}
            placeholder={
              isAr
                ? "ابحث باسم السورة أو رقمها"
                : "Search by surah name or number"
            }
          />
          <FlatList
            data={filteredSurahs}
            keyExtractor={(item) => String(item.number)}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            ItemSeparatorComponent={() => <Divider />}
            renderItem={({ item }) => {
              const selected = item.number === surahNumber;
              return (
                <ListItem
                  title={item.name}
                  selected={selected}
                  onPress={() => selectSurah(item.number)}
                  leading={
                    <View
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: radii.sm,
                        backgroundColor: selected
                          ? colors.surface
                          : colors.surfaceSecondary,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Text style={[typography.label, { color: colors.primaryText }]}>
                        {item.number}
                      </Text>
                    </View>
                  }
                  trailing={
                    <Text style={[typography.caption, { color: colors.textSecondary }]}>
                      {isAr ? `${item.ayahs.length} آية` : `${item.ayahs.length} Ayahs`}
                    </Text>
                  }
                />
              );
            }}
            ListEmptyComponent={
              <EmptyState
                bordered={false}
                icon="search-outline"
                title={isAr ? "لا توجد نتائج" : "No results"}
                description={
                  isAr ? "لم يتم العثور على السورة." : "No surah found."
                }
              />
            }
          />
        </AppModal>
      </Screen>
    </AuthGuard>
  );
}
