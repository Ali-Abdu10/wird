import { Ionicons } from "@expo/vector-icons";
import { useFonts } from "expo-font";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AuthGuard } from "@/components/auth-guard";
import { mushafFonts } from "@/components/quran/mushaf-fonts";
import { MushafPage } from "@/components/quran/mushaf-page";
import { MushafPager } from "@/components/quran/mushaf-pager";
import { SURAH_TITLE_FONT } from "@/components/quran/surah-header";
import { useLocalization } from "@/lib/localization-provider";
import {
  TOTAL_MUSHAF_PAGES,
  getMushafNeighborPageNumbers,
} from "@/lib/quran/mushaf-assets";

const HEADER_HEIGHT = 44;
/** Fonts fetched ahead on each side of the page on screen. */
const PRELOAD_RADIUS = 2;

const PAGE_BACKGROUND = "#FBFAF5";
const INK = "#1F1F1F";
const ACCENT = "#263B31";

function MushafPagePreview() {
  const { language } = useLocalization();
  const isAr = language === "ar";
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [selectedPageIndex, setSelectedPageIndex] = useState(0);
  const [jumpText, setJumpText] = useState("1");
  const [area, setArea] = useState<{ width: number; height: number } | null>(null);

  const selectedPageNumber = selectedPageIndex + 1;
  // Only the title font is fixed; page fonts load as the reader reaches them.
  const [fontsLoaded, fontError] = useFonts({
    [SURAH_TITLE_FONT]: require("../../assets/fonts/Amiri_700Bold.ttf"),
  });

  useEffect(() => {
    for (const pageNumber of getMushafNeighborPageNumbers(selectedPageNumber, PRELOAD_RADIUS)) {
      void mushafFonts.ensure(pageNumber);
    }
  }, [selectedPageNumber]);

  const setPageNumber = useCallback((pageNumber: number) => {
    const nextPage = Math.max(1, Math.min(TOTAL_MUSHAF_PAGES, Math.trunc(pageNumber)));
    setSelectedPageIndex(nextPage - 1);
    setJumpText(String(nextPage));
  }, []);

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
        <MushafPage pageNumber={index + 1} width={area.width} height={area.height} isAr={isAr} />
      ) : null,
    [area, isAr],
  );

  let body;
  if (!fontsLoaded && !fontError) {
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
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isAr ? "رجوع إلى قارئ القرآن" : "Back to Quran reader"}
          onPress={() => router.replace("/quran")}
          hitSlop={10}
          style={{ width: 36, height: 36, alignItems: "center", justifyContent: "center" }}
        >
          <Ionicons name="arrow-forward" size={20} color={ACCENT} />
        </Pressable>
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
        <View style={{ width: 36 }} />
      </View>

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
    </View>
  );
}

export default function MushafPagePreviewScreen() {
  return (
    <AuthGuard>
      <MushafPagePreview />
    </AuthGuard>
  );
}
