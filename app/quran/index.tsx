import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { FlatList, Modal, Pressable, Text, TextInput, View } from "react-native";

import quranData from "@/assets/quran/quran.json";
import { AuthGuard } from "@/components/auth-guard";
import { AppScreen } from "@/components/ui/app-screen";
import { IconButton } from "@/components/ui/wird-ui";
import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";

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
            className="text-xs font-bold uppercase tracking-[1.5px]"
          >
            {isAr
              ? `سورة رقم ${surah.number} · ${surah.ayahs.length} آية`
              : `Surah ${surah.number} · ${surah.ayahs.length} Ayahs`}
          </Text>
        </View>
        <Text
          className="text-[28px] font-bold tracking-[-0.5px]"
          style={{ color: colors.foreground }}
        >
          {surah.name}
        </Text>
        {bismillah ? (
          <Text
            selectable
            style={{
              color: colors.primary,
              fontSize: Math.max(24, fontSize - 1),
              lineHeight: Math.max(44, fontSize * 2.05),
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
        {isAr
          ? "النص العثماني (تنزيل) · متاح بدون إنترنت · معروض كما ورد تماماً"
          : "Tanzil Uthmani text · Available offline · Text is displayed exactly as supplied"}
      </Text>
    </View>
  );

  return (
    <AuthGuard>
      <AppScreen scroll={false}>
        <View className="flex-1 gap-3 pb-3">
          {/* Top Bar */}
          <View className="flex-row items-center justify-between gap-3">
            <IconButton
              icon={isRTL ? "arrow-forward" : "arrow-back"}
              accessibilityLabel={isAr ? "رجوع" : "Back"}
              onPress={() => router.back()}
            />
            <View className="flex-1">
              <Text className="text-[11px] font-bold uppercase tracking-[2.5px] text-accent">
                {isAr ? "المصحف بدون إنترنت" : "Offline Quran"}
              </Text>
              <Text className="text-[26px] font-bold leading-[34px] tracking-[-0.4px] text-foreground">
                {isAr ? "قارئ القرآن" : "Quran reader"}
              </Text>
            </View>
            <IconButton
              icon={bookmarked ? "bookmark" : "bookmark-outline"}
              filled={bookmarked}
              accessibilityLabel={
                isAr ? "حفظ العلامة المرجعية" : "Save reading bookmark"
              }
              onPress={() => void saveBookmark()}
            />
          </View>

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
                  paddingHorizontal: 16,
                  opacity: pressed ? 0.78 : 1,
                },
              ]}
            >
              <Text className="font-bold text-foreground">
                {surah.number}. {surah.name}
              </Text>
              <Ionicons name="chevron-down" size={18} color={colors.muted} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isAr ? "تصغير الخط" : "Decrease font size"}
              onPress={() => setFontSize((size) => Math.max(20, size - 2))}
              style={({ pressed }) => [
                {
                  height: 48,
                  width: 48,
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
              accessibilityLabel={isAr ? "تكبير الخط" : "Increase font size"}
              onPress={() => setFontSize((size) => Math.min(38, size + 2))}
              style={({ pressed }) => [
                {
                  height: 48,
                  width: 48,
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
                  accessibilityLabel={`Surah ${surah.name}, Ayah ${item.number}`}
                  onPress={() => void savePosition(surah.number, item.number)}
                  style={({ pressed }) => [
                    {
                      marginBottom: 10,
                      borderRadius: 18,
                      paddingHorizontal: 16,
                      paddingVertical: 16,
                      backgroundColor: active
                        ? `${colors.primary}12`
                        : colors.surface,
                      borderWidth: 1,
                      borderColor: active
                        ? `${colors.primary}55`
                        : colors.border,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Text
                    selectable
                    style={{
                      color: colors.foreground,
                      fontSize,
                      lineHeight: fontSize * 2.2,
                      writingDirection: "rtl",
                      textAlign: "right",
                    }}
                  >
                    {item.text}
                    <Text
                      style={{
                        color: colors.accent,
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
                    {isAr ? "السورة السابقة" : "Previous surah"}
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
                  <Text
                    style={{ color: colors.background }}
                    className="font-bold"
                  >
                    {isAr ? "السورة التالية" : "Next surah"}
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
            {isAr
              ? `سورة ${surah.number} / 114 · آية ${ayahNumber} / ${surah.ayahs.length}`
              : `${surah.number} / 114 · Ayah ${ayahNumber} / ${surah.ayahs.length}`}
          </Text>
        </View>

        {/* Surah Picker Modal */}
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
              <Text className="text-[26px] font-bold leading-[34px] tracking-[-0.4px] text-foreground">
                {isAr ? "اختر سورة" : "Choose a surah"}
              </Text>
              <IconButton
                icon="close"
                accessibilityLabel={isAr ? "إغلاق" : "Close"}
                onPress={() => setPickerVisible(false)}
              />
            </View>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={
                isAr
                  ? "ابحث باسم السورة أو رقمها"
                  : "Search by surah name or number"
              }
              placeholderTextColor={colors.muted}
              className="mb-4 min-h-12 rounded-2xl border border-border bg-surface px-4 text-base text-foreground"
              autoCorrect={false}
            />
            <FlatList
              data={filteredSurahs}
              keyExtractor={(item) => String(item.number)}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => selectSurah(item.number)}
                  style={({ pressed }) => [
                    {
                      marginBottom: 8,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      borderRadius: 16,
                      borderWidth: 1,
                      borderColor:
                        item.number === surahNumber
                          ? colors.primary
                          : colors.border,
                      backgroundColor:
                        item.number === surahNumber
                          ? `${colors.primary}10`
                          : colors.surface,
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
                      <Text className="font-bold text-primary">
                        {item.number}
                      </Text>
                    </View>
                    <Text className="font-bold text-foreground">
                      {item.name}
                    </Text>
                  </View>
                  <Text className="text-xs text-muted">
                    {isAr
                      ? `${item.ayahs.length} آية`
                      : `${item.ayahs.length} Ayahs`}
                  </Text>
                </Pressable>
              )}
              ListEmptyComponent={
                <Text className="py-8 text-center text-muted">
                  {isAr ? "لم يتم العثور على السورة." : "No surah found."}
                </Text>
              }
            />
          </View>
        </Modal>
      </AppScreen>
    </AuthGuard>
  );
}
