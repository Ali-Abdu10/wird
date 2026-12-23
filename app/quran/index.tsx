import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useRef, useState } from "react";
import { FlatList, Modal, Pressable, Text, TextInput, View } from "react-native";

import quranData from "@/assets/quran/quran.json";
import { AuthGuard } from "@/components/auth-guard";
import { AppScreen } from "@/components/ui/app-screen";
import { useColors } from "@/hooks/use-colors";

type QuranAyah = { number: number; text: string; bismillah?: string };
type QuranSurah = { number: number; name: string; ayahs: QuranAyah[] };
type QuranDataset = { source: string; edition: string; version: string; surahs: QuranSurah[] };

const dataset = quranData as QuranDataset;
const LAST_POSITION_KEY = "wird:quran:last-position";
const BOOKMARK_KEY = "wird:quran:bookmark";

export default function QuranReaderScreen() {
  const colors = useColors();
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
    return dataset.surahs.filter((item) =>
      item.name.toLocaleLowerCase().includes(normalized) ||
      String(item.number).includes(normalized),
    );
  }, [query]);

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(LAST_POSITION_KEY)
      .then((raw) => {
        if (!active || !raw) return;
        const saved = JSON.parse(raw) as { surahNumber?: number; ayahNumber?: number };
        if (saved.surahNumber && saved.surahNumber >= 1 && saved.surahNumber <= 114) {
          setSurahNumber(saved.surahNumber);
          const maxAyah = dataset.surahs[saved.surahNumber - 1]?.ayahs.length ?? 1;
          setAyahNumber(Math.min(Math.max(saved.ayahNumber ?? 1, 1), maxAyah));
        }
      })
      .catch(() => undefined);
    void AsyncStorage.getItem(BOOKMARK_KEY).then((raw) => {
      if (active && raw) setBookmarked(true);
    }).catch(() => undefined);
    return () => { active = false; };
  }, []);

  const savePosition = async (nextSurah: number, nextAyah: number) => {
    setSurahNumber(nextSurah);
    setAyahNumber(nextAyah);
    setFeedback("");
    try {
      await AsyncStorage.setItem(LAST_POSITION_KEY, JSON.stringify({
        surahNumber: nextSurah,
        ayahNumber: nextAyah,
      }));
    } catch {
      setFeedback("Could not save your reading position on this device.");
    }
  };

  const saveBookmark = async () => {
    try {
      const position = JSON.stringify({ surahNumber, ayahNumber });
      await AsyncStorage.setItem(BOOKMARK_KEY, position);
      await AsyncStorage.setItem(LAST_POSITION_KEY, position);
      setBookmarked(true);
      setFeedback("Bookmark saved on this device.");
    } catch {
      setFeedback("Could not save the bookmark on this device.");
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
      listRef.current?.scrollToIndex({ index: Math.max(0, ayahNumber - 1), animated: false, viewPosition: 0.15 });
    }, 150);
    return () => clearTimeout(timer);
  }, [surahNumber, ayahNumber]);

  const bismillah = surah.ayahs[0]?.bismillah;
  const listHeader = (
    <View className="gap-4 px-5 pb-5 pt-4">
      <View className="items-center gap-2 rounded-3xl border px-4 py-5" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
        <Text className="text-xs font-bold uppercase tracking-[2px]" style={{ color: colors.muted }}>Surah {surah.number} · {surah.ayahs.length} Ayahs</Text>
        <Text className="text-2xl font-bold" style={{ color: colors.foreground }}>{surah.name}</Text>
        {bismillah ? (
          <Text
            selectable
            style={{ color: colors.primary, fontSize: Math.max(22, fontSize - 2), lineHeight: Math.max(38, fontSize * 1.7), writingDirection: "rtl", textAlign: "center" }}
          >
            {bismillah}
          </Text>
        ) : null}
      </View>
      <Text className="text-center text-xs leading-5" style={{ color: colors.muted }}>
        Tanzil Uthmani text · Available offline · Text is displayed exactly as supplied
      </Text>
    </View>
  );

  return (
    <AuthGuard>
      <AppScreen scroll={false}>
        <View className="flex-1 gap-3 pb-3">
          <View className="flex-row items-center justify-between gap-3">
            <View className="flex-1">
              <Text className="text-xs font-bold uppercase tracking-[2px] text-primary">Offline Quran</Text>
              <Text className="text-2xl font-bold text-foreground">Quran reader</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Save reading bookmark"
              onPress={() => void saveBookmark()}
              className="h-11 w-11 items-center justify-center rounded-full border border-border bg-surface"
            >
              <Ionicons name={bookmarked ? "bookmark" : "bookmark-outline"} size={21} color={colors.primary} />
            </Pressable>
          </View>

          <View className="flex-row items-center gap-2">
            <Pressable
              accessibilityRole="button"
              onPress={() => setPickerVisible(true)}
              className="min-h-12 flex-1 flex-row items-center justify-between rounded-2xl border border-border bg-surface px-4"
            >
              <View className="flex-row items-center gap-2">
                <Text className="font-bold text-foreground">{surah.number}. {surah.name}</Text>
              </View>
              <Ionicons name="chevron-down" size={18} color={colors.muted} />
            </Pressable>
            <Pressable onPress={() => setFontSize((size) => Math.max(20, size - 2))} className="h-12 w-12 items-center justify-center rounded-2xl border border-border bg-surface">
              <Text className="font-bold text-foreground">A−</Text>
            </Pressable>
            <Pressable onPress={() => setFontSize((size) => Math.min(38, size + 2))} className="h-12 w-12 items-center justify-center rounded-2xl border border-border bg-surface">
              <Text className="font-bold text-foreground">A+</Text>
            </Pressable>
          </View>

          {feedback ? <Text className="rounded-xl bg-primary/10 px-3 py-2 text-xs font-semibold text-primary">{feedback}</Text> : null}

          <FlatList
            ref={listRef}
            key={surah.number}
            className="flex-1"
            data={surah.ayahs}
            keyExtractor={(item) => String(item.number)}
            ListHeaderComponent={listHeader}
            contentContainerStyle={{ paddingBottom: 20 }}
            showsVerticalScrollIndicator={false}
            initialNumToRender={18}
            windowSize={7}
            onScrollToIndexFailed={({ index }) => {
              setTimeout(() => listRef.current?.scrollToIndex({ index, animated: false, viewPosition: 0.15 }), 150);
            }}
            renderItem={({ item }) => {
              const active = item.number === ayahNumber;
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Surah ${surah.name}, Ayah ${item.number}`}
                  onPress={() => void savePosition(surah.number, item.number)}
                  className="mx-5 mb-2 rounded-2xl px-4 py-4"
                  style={{
                    backgroundColor: active ? colors.primary + "12" : colors.surface,
                    borderWidth: active ? 1 : 0,
                    borderColor: active ? colors.primary + "55" : "transparent",
                  }}
                >
                  <Text
                    selectable
                    style={{
                      color: colors.foreground,
                      fontSize,
                      lineHeight: fontSize * 2,
                      writingDirection: "rtl",
                      textAlign: "right",
                    }}
                  >
                    {item.text}
                    <Text style={{ color: colors.primary, fontSize: Math.max(14, fontSize - 7) }}>  ۞{item.number} </Text>
                  </Text>
                </Pressable>
              );
            }}
            ListFooterComponent={
              <View className="mx-5 mt-3 flex-row items-center justify-between gap-3">
                <Pressable
                  disabled={surahNumber === 1}
                  onPress={() => moveSurah(-1)}
                  className="min-h-12 flex-1 flex-row items-center justify-center gap-2 rounded-2xl border border-border bg-surface"
                  style={{ opacity: surahNumber === 1 ? 0.35 : 1 }}
                >
                  <Ionicons name="chevron-back" size={18} color={colors.foreground} />
                  <Text className="font-bold text-foreground">Previous surah</Text>
                </Pressable>
                <Pressable
                  disabled={surahNumber === 114}
                  onPress={() => moveSurah(1)}
                  className="min-h-12 flex-1 flex-row items-center justify-center gap-2 rounded-2xl bg-primary"
                  style={{ opacity: surahNumber === 114 ? 0.35 : 1 }}
                >
                  <Text className="font-bold text-background">Next surah</Text>
                  <Ionicons name="chevron-forward" size={18} color={colors.background} />
                </Pressable>
              </View>
            }
          />
          <Text className="text-center text-[11px] text-muted">
            {surah.number} / 114 · Ayah {ayahNumber} / {surah.ayahs.length}
          </Text>
        </View>

        <Modal visible={pickerVisible} animationType="slide" onRequestClose={() => setPickerVisible(false)}>
          <View className="flex-1 px-5 pb-5 pt-14" style={{ backgroundColor: colors.background }}>
            <View className="mb-4 flex-row items-center justify-between">
              <Text className="text-2xl font-bold text-foreground">Choose a surah</Text>
              <Pressable onPress={() => setPickerVisible(false)} className="h-10 w-10 items-center justify-center rounded-full bg-surface">
                <Ionicons name="close" size={22} color={colors.foreground} />
              </Pressable>
            </View>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search by surah name or number"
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
                  onPress={() => selectSurah(item.number)}
                  className="mb-2 flex-row items-center justify-between rounded-2xl border border-border bg-surface px-4 py-4"
                >
                  <View className="flex-row items-center gap-3">
                    <View className="h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                      <Text className="font-bold text-primary">{item.number}</Text>
                    </View>
                    <Text className="font-bold text-foreground">{item.name}</Text>
                  </View>
                  <Text className="text-xs text-muted">{item.ayahs.length} Ayahs</Text>
                </Pressable>
              )}
              ListEmptyComponent={<Text className="py-8 text-center text-muted">No surah found.</Text>}
            />
          </View>
        </Modal>
      </AppScreen>
    </AuthGuard>
  );
}
