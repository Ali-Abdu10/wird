import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { useFonts } from "expo-font";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AuthGuard } from "@/components/auth-guard";
import { mushafFonts } from "@/components/quran/mushaf-fonts";
import { MushafIndexModal, type IndexTarget } from "@/components/quran/mushaf-index-modal";
import { MushafPage } from "@/components/quran/mushaf-page";
import { MushafPager } from "@/components/quran/mushaf-pager";
import { SURAH_TITLE_FONT } from "@/components/quran/surah-header";
import { useLocalization } from "@/lib/localization-provider";
import {
  TOTAL_MUSHAF_PAGES,
  getMushafNeighborPageNumbers,
} from "@/lib/quran/mushaf-assets";
import {
  BOOKMARK_KEY,
  LAST_POSITION_KEY,
  parseStoredPage,
  serializePage,
} from "@/lib/quran/reading-position";

const HEADER_HEIGHT = 44;
const HEADER_BUTTON = { width: 36, height: 36, alignItems: "center", justifyContent: "center" } as const;
/** Both sides of the header match, so the page number stays centred. */
const SIDE_WIDTH = 72;
/** Fonts fetched ahead on each side of the page on screen. */
const PRELOAD_RADIUS = 2;

const PAGE_BACKGROUND = "#FBFAF5";
const INK = "#1F1F1F";
const ACCENT = "#263B31";

function MushafReader() {
  const { language, isRTL } = useLocalization();
  const isAr = language === "ar";
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [selectedPageIndex, setSelectedPageIndex] = useState(0);
  const [jumpText, setJumpText] = useState("1");
  const [area, setArea] = useState<{ width: number; height: number } | null>(null);

  // The pager waits for the saved page, so it opens there and page 1 never
  // overwrites it.
  const [restored, setRestored] = useState(false);
  const [bookmarkPage, setBookmarkPage] = useState<number | null>(null);
  const [indexVisible, setIndexVisible] = useState(false);
  /** The ayah chosen from the index, shaded until the page is turned. */
  const [highlight, setHighlight] = useState<{ page: number; ayahKey: string } | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);

  const selectedPageNumber = selectedPageIndex + 1;
  // Only the title font is fixed; page fonts load as the reader reaches them.
  const [fontsLoaded, fontError] = useFonts({
    [SURAH_TITLE_FONT]: require("../../assets/fonts/Amiri_700Bold.ttf"),
  });

  useEffect(() => {
    if (!restored) return;
    for (const pageNumber of getMushafNeighborPageNumbers(selectedPageNumber, PRELOAD_RADIUS)) {
      void mushafFonts.ensure(pageNumber);
    }
  }, [restored, selectedPageNumber]);

  const setPageNumber = useCallback((pageNumber: number) => {
    const nextPage = Math.max(1, Math.min(TOTAL_MUSHAF_PAGES, Math.trunc(pageNumber)));
    setSelectedPageIndex(nextPage - 1);
    setJumpText(String(nextPage));
    setHighlight((current) => (current?.page === nextPage ? current : null));
  }, []);

  useEffect(() => {
    let active = true;
    const read = (key: string) => AsyncStorage.getItem(key).catch(() => null);
    void Promise.all([read(LAST_POSITION_KEY), read(BOOKMARK_KEY)]).then(([last, bookmark]) => {
      if (!active) return;
      setPageNumber(parseStoredPage(last) ?? 1);
      setBookmarkPage(parseStoredPage(bookmark));
      setRestored(true);
    });
    return () => {
      active = false;
    };
  }, [setPageNumber]);

  useEffect(() => {
    if (!restored) return;
    AsyncStorage.setItem(LAST_POSITION_KEY, serializePage(selectedPageNumber)).then(
      () => setSaveFailed(false),
      () => setSaveFailed(true),
    );
  }, [restored, selectedPageNumber]);

  const isBookmarked = bookmarkPage === selectedPageNumber;

  const toggleBookmark = useCallback(async () => {
    const next = isBookmarked ? null : selectedPageNumber;
    try {
      if (next === null) await AsyncStorage.removeItem(BOOKMARK_KEY);
      else await AsyncStorage.setItem(BOOKMARK_KEY, serializePage(next));
      setBookmarkPage(next);
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    }
  }, [isBookmarked, selectedPageNumber]);

  const openTarget = useCallback(
    ({ page, ayahKey }: IndexTarget) => {
      setIndexVisible(false);
      setPageNumber(page);
      setHighlight(ayahKey ? { page, ayahKey } : null);
    },
    [setPageNumber],
  );

  const goBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)");
  }, [router]);

  const handleSelectedIndexChange = useCallback(
    (index: number) => setPageNumber(index + 1),
    [setPageNumber],
  );

  const jumpToTypedPage = useCallback(() => {
    const parsed = Number.parseInt(jumpText, 10);
    if (Number.isFinite(parsed)) setPageNumber(parsed);
  }, [jumpText, setPageNumber]);

  const renderPage = useCallback(
    (index: number) =>
      area ? (
        <MushafPage
          pageNumber={index + 1}
          width={area.width}
          height={area.height}
          isAr={isAr}
          highlightAyah={highlight?.page === index + 1 ? highlight.ayahKey : undefined}
        />
      ) : null,
    [area, highlight, isAr],
  );

  let body;
  if (!restored || (!fontsLoaded && !fontError)) {
    body = (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator color={ACCENT} />
      </View>
    );
  } else if (fontError) {
    body = (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", padding: 24 }}>
        <Text style={{ color: INK, textAlign: "center" }}>
          {isAr ? "تعذّر تحميل خطوط المصحف" : "Could not load the Mushaf fonts"}
        </Text>
        <Text style={{ color: ACCENT, marginTop: 8, textAlign: "center" }}>{String(fontError)}</Text>
      </View>
    );
  } else {
    body = area ? (
      <MushafPager
        pageCount={TOTAL_MUSHAF_PAGES}
        selectedIndex={selectedPageIndex}
        onSelectedIndexChange={handleSelectedIndexChange}
        renderPage={renderPage}
      />
    ) : null;
  }

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: PAGE_BACKGROUND,
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}
    >
      <View
        style={{
          height: HEADER_HEIGHT,
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 8,
        }}
      >
        <View style={{ width: SIDE_WIDTH, flexDirection: "row" }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isAr ? "رجوع" : "Back"}
            onPress={goBack}
            hitSlop={6}
            style={HEADER_BUTTON}
          >
            <Ionicons name={isRTL ? "arrow-forward" : "arrow-back"} size={20} color={ACCENT} />
          </Pressable>
        </View>
        <View style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center" }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isAr ? "الصفحة السابقة" : "Previous page"}
            onPress={() => setPageNumber(selectedPageNumber - 1)}
            disabled={selectedPageNumber <= 1}
            style={{ width: 36, height: 36, alignItems: "center", justifyContent: "center", opacity: selectedPageNumber <= 1 ? 0.35 : 1 }}
          >
            <Ionicons name="chevron-back" size={18} color={ACCENT} />
          </Pressable>
          <TextInput
            testID="mushaf-page-jump"
            value={jumpText}
            onChangeText={setJumpText}
            onSubmitEditing={jumpToTypedPage}
            onBlur={() => setJumpText(String(selectedPageNumber))}
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={3}
            selectTextOnFocus
            accessibilityLabel={isAr ? "رقم صفحة المصحف" : "Mushaf page number"}
            style={{
              width: 54,
              height: 34,
              borderBottomWidth: 1,
              borderBottomColor: ACCENT,
              color: ACCENT,
              textAlign: "center",
              fontSize: 13,
              fontWeight: "600",
              writingDirection: "ltr",
            }}
          />
          <Text testID="mushaf-page-number" style={{ color: ACCENT, fontSize: 13, fontWeight: "600", marginStart: 6 }}>
            {`/ ${TOTAL_MUSHAF_PAGES}`}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isAr ? "الصفحة التالية" : "Next page"}
            onPress={() => setPageNumber(selectedPageNumber + 1)}
            disabled={selectedPageNumber >= TOTAL_MUSHAF_PAGES}
            style={{ width: 36, height: 36, alignItems: "center", justifyContent: "center", opacity: selectedPageNumber >= TOTAL_MUSHAF_PAGES ? 0.35 : 1 }}
          >
            <Ionicons name="chevron-forward" size={18} color={ACCENT} />
          </Pressable>
        </View>
        <View style={{ width: SIDE_WIDTH, flexDirection: "row" }}>
          <Pressable
            testID="mushaf-bookmark"
            accessibilityRole="button"
            accessibilityState={{ selected: isBookmarked }}
            accessibilityLabel={
              isBookmarked
                ? isAr ? "إزالة العلامة المرجعية" : "Remove bookmark"
                : isAr ? "وضع علامة مرجعية على الصفحة" : "Bookmark this page"
            }
            onPress={() => void toggleBookmark()}
            disabled={!restored}
            style={HEADER_BUTTON}
          >
            <Ionicons name={isBookmarked ? "bookmark" : "bookmark-outline"} size={19} color={ACCENT} />
          </Pressable>
          <Pressable
            testID="mushaf-index-open"
            accessibilityRole="button"
            accessibilityLabel={isAr ? "الفهرس" : "Index"}
            onPress={() => setIndexVisible(true)}
            disabled={!restored}
            style={HEADER_BUTTON}
          >
            <Ionicons name="list" size={21} color={ACCENT} />
          </Pressable>
        </View>
      </View>

      {saveFailed ? (
        <Text accessibilityRole="alert" style={{ color: INK, textAlign: "center", fontSize: 12 }}>
          {isAr
            ? "تعذّر حفظ موضع القراءة أو العلامة على هذا الجهاز."
            : "Could not save your place or bookmark on this device."}
        </Text>
      ) : null}

      <View
        style={{ flex: 1 }}
        onLayout={(event) => {
          const { width, height } = event.nativeEvent.layout;
          setArea((previous) =>
            previous && previous.width === width && previous.height === height
              ? previous
              : { width, height },
          );
        }}
      >
        {body}
      </View>

      <MushafIndexModal
        visible={indexVisible}
        currentPage={selectedPageNumber}
        bookmarkPage={bookmarkPage}
        onClose={() => setIndexVisible(false)}
        onSelect={openTarget}
      />
    </View>
  );
}

export default function QuranReaderScreen() {
  return (
    <AuthGuard>
      <MushafReader />
    </AuthGuard>
  );
}
