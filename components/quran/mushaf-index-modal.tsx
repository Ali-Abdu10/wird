import { useMemo, useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";

import quranData from "../../assets/quran/quran.json";
import {
  getAyahPage,
  getPageSurahs,
  getSurahStartPage,
  normalizeIndexQuery,
  parseAyahReference,
} from "../../lib/quran/mushaf-index";
import { AppModal, Divider, EmptyState, ListItem, SearchInput } from "@/components/ui";
import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";
import { radii, spacing, typography } from "@/theme";

const surahs = quranData.surahs;
const PAGE_NUMBERS = Array.from({ length: 604 }, (_, index) => index + 1);

type Tab = "surahs" | "ayahs" | "pages";

export type IndexTarget = { page: number; ayahKey?: string };

type Props = {
  visible: boolean;
  currentPage: number;
  bookmarkPage: number | null;
  onClose: () => void;
  onSelect: (target: IndexTarget) => void;
};

/** The Mushaf index: jump to a surah, an ayah or a page. */
export function MushafIndexModal({ visible, onClose, ...contentProps }: Props) {
  const { language } = useLocalization();
  return (
    <AppModal
      visible={visible}
      onClose={onClose}
      presentation="sheet"
      title={language === "ar" ? "الفهرس" : "Index"}
      style={{ height: "85%" }}
    >
      {/* Mounted per opening, so it starts from the page being read. */}
      {visible ? <IndexContent {...contentProps} /> : null}
    </AppModal>
  );
}

function IndexContent({
  currentPage,
  bookmarkPage,
  onSelect,
}: Pick<Props, "currentPage" | "bookmarkPage" | "onSelect">) {
  const colors = useColors();
  const { language, isRTL } = useLocalization();
  const isAr = language === "ar";
  const [tab, setTab] = useState<Tab>("surahs");
  const [query, setQuery] = useState("");
  const currentSurah = getPageSurahs(currentPage)[0]?.surahNumber ?? 1;
  const [ayahSurah, setAyahSurah] = useState<number | null>(currentSurah);

  const pageLabel = (page: number) => (isAr ? `صفحة ${page}` : `Page ${page}`);
  const surahName = (number: number) => surahs[number - 1].name;

  const changeTab = (next: Tab) => {
    setTab(next);
    setQuery("");
  };

  const normalized = normalizeIndexQuery(query);
  const surahMatches = useMemo(
    () =>
      surahs.filter(
        (surah) =>
          !normalized ||
          normalizeIndexQuery(surah.name).includes(normalized) ||
          String(surah.number) === normalized,
      ),
    [normalized],
  );

  const trailing = (text: string) => (
    <Text style={[typography.caption, { color: colors.textSecondary }]}>{text}</Text>
  );

  const badge = (number: number) => (
    <View
      style={{
        width: 36,
        height: 36,
        borderRadius: radii.sm,
        backgroundColor: colors.surfaceSecondary,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={[typography.label, { color: colors.primaryText }]}>{number}</Text>
    </View>
  );

  const empty = (
    <EmptyState
      bordered={false}
      icon="search-outline"
      title={isAr ? "لا توجد نتائج" : "No results"}
      description={isAr ? "جرّب اسمًا أو رقمًا آخر." : "Try another name or number."}
    />
  );

  const listProps = {
    style: { flex: 1 },
    keyboardShouldPersistTaps: "handled",
    ItemSeparatorComponent: Divider,
    ListEmptyComponent: empty,
  } as const;

  const surahList = (onPick: (surahNumber: number) => void) => (
    <FlatList
      {...listProps}
      data={surahMatches}
      keyExtractor={(item) => String(item.number)}
      initialNumToRender={15}
      renderItem={({ item }) => (
        <ListItem
          title={item.name}
          subtitle={isAr ? `${item.ayahs.length} آية` : `${item.ayahs.length} ayahs`}
          selected={item.number === currentSurah}
          leading={badge(item.number)}
          trailing={trailing(pageLabel(getSurahStartPage(item.number)!))}
          onPress={() => onPick(item.number)}
        />
      )}
    />
  );

  let body;
  if (tab === "surahs") {
    body = surahList((number) => onSelect({ page: getSurahStartPage(number)! }));
  } else if (tab === "ayahs") {
    const reference = parseAyahReference(query);
    if (reference) {
      const { surahNumber, ayahNumber, page } = reference;
      body = (
        <View style={{ flex: 1 }}>
          <ListItem
            title={`${surahName(surahNumber)} · ${isAr ? "آية" : "Ayah"} ${ayahNumber}`}
            subtitle={surahs[surahNumber - 1].ayahs[ayahNumber - 1].text}
            trailing={trailing(pageLabel(page))}
            onPress={() => onSelect({ page, ayahKey: `${surahNumber}:${ayahNumber}` })}
          />
        </View>
      );
    } else if (ayahSurah === null) {
      body = surahList((number) => {
        setAyahSurah(number);
        setQuery("");
      });
    } else {
      const ayahs = surahs[ayahSurah - 1].ayahs.filter(
        (ayah) => !normalized || String(ayah.number).startsWith(normalized),
      );
      body = (
        <View style={{ flex: 1, gap: spacing.sm }}>
          <ListItem
            title={`${ayahSurah}. ${surahName(ayahSurah)}`}
            subtitle={isAr ? "تغيير السورة" : "Change surah"}
            showChevron
            onPress={() => {
              setAyahSurah(null);
              setQuery("");
            }}
          />
          <Divider />
          <FlatList
            {...listProps}
            key={ayahSurah}
            data={ayahs}
            keyExtractor={(item) => String(item.number)}
            initialNumToRender={15}
            renderItem={({ item }) => {
              const page = getAyahPage(ayahSurah, item.number)!;
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${surahName(ayahSurah)} ${item.number}، ${pageLabel(page)}`}
                  onPress={() => onSelect({ page, ayahKey: `${ayahSurah}:${item.number}` })}
                  style={({ pressed }) => ({
                    flexDirection: "row",
                    alignItems: "center",
                    gap: spacing.md,
                    paddingVertical: spacing.md,
                    paddingHorizontal: spacing.sm,
                    backgroundColor: pressed ? colors.surfaceSecondary : "transparent",
                  })}
                >
                  {badge(item.number)}
                  <Text
                    numberOfLines={1}
                    style={{
                      flex: 1,
                      color: colors.textPrimary,
                      fontSize: 18,
                      lineHeight: 34,
                      textAlign: isRTL ? "right" : "left",
                      writingDirection: "rtl",
                    }}
                  >
                    {item.text}
                  </Text>
                  {trailing(pageLabel(page))}
                </Pressable>
              );
            }}
          />
        </View>
      );
    }
  } else {
    const pages = normalized
      ? PAGE_NUMBERS.filter((page) => String(page).startsWith(normalized))
      : PAGE_NUMBERS;
    body = (
      <FlatList
        {...listProps}
        data={pages}
        keyExtractor={String}
        initialNumToRender={15}
        // Opens on the page being read; rows have one height.
        initialScrollIndex={normalized ? 0 : currentPage - 1}
        getItemLayout={(_, index) => ({ length: PAGE_ROW + 1, offset: (PAGE_ROW + 1) * index, index })}
        renderItem={({ item }) => (
          <ListItem
            title={pageLabel(item)}
            subtitle={getPageSurahs(item)
              .map((part) => {
                const range =
                  part.firstAyah === part.lastAyah
                    ? `${part.firstAyah}`
                    : `${part.firstAyah}–${part.lastAyah}`;
                return `${surahName(part.surahNumber)} (${range})`;
              })
              .join(isAr ? "، " : ", ")}
            selected={item === currentPage}
            onPress={() => onSelect({ page: item })}
            style={{ height: PAGE_ROW }}
          />
        )}
      />
    );
  }

  const tabs: { value: Tab; label: string }[] = [
    { value: "surahs", label: isAr ? "السور" : "Surahs" },
    { value: "ayahs", label: isAr ? "الآيات" : "Ayahs" },
    { value: "pages", label: isAr ? "الصفحات" : "Pages" },
  ];

  return (
    <View style={{ flex: 1, gap: spacing.md }}>
      {bookmarkPage ? (
        <ListItem
          title={isAr ? "الانتقال إلى العلامة المرجعية" : "Go to bookmark"}
          leadingIcon="bookmark"
          trailing={trailing(pageLabel(bookmarkPage))}
          onPress={() => onSelect({ page: bookmarkPage })}
        />
      ) : null}

      <View
        accessibilityRole="tablist"
        style={{
          flexDirection: "row",
          gap: spacing.xs,
          padding: spacing.xs,
          borderRadius: radii.control,
          backgroundColor: colors.surfaceSecondary,
        }}
      >
        {tabs.map((item) => (
          <Pressable
            key={item.value}
            testID={`mushaf-index-tab-${item.value}`}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === item.value }}
            onPress={() => changeTab(item.value)}
            style={{
              flex: 1,
              minHeight: 40,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: radii.sm,
              backgroundColor: tab === item.value ? colors.primary : "transparent",
            }}
          >
            <Text
              style={[
                typography.label,
                { color: tab === item.value ? colors.onPrimary : colors.textPrimary },
              ]}
            >
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <SearchInput
        testID="mushaf-index-search"
        value={query}
        onChangeText={setQuery}
        placeholder={
          tab === "surahs"
            ? isAr
              ? "ابحث باسم السورة أو رقمها"
              : "Search by surah name or number"
            : tab === "ayahs"
              ? isAr
                ? "رقم الآية، أو سورة:آية مثل 2:255"
                : "Ayah number, or surah:ayah like 2:255"
              : isAr
                ? "رقم الصفحة"
                : "Page number"
        }
      />

      {body}
    </View>
  );
}

const PAGE_ROW = 72;
