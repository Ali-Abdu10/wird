import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { AuthGuard } from "@/components/auth-guard";
import { AppScreen } from "@/components/ui/app-screen";
import { Card, IconButton, Pill, PrimaryButton } from "@/components/ui/wird-ui";
import { mockQuranPages } from "@/features/mock-data";
import { useAuth } from "@/lib/auth-provider";
import { upsertReadingBookmark } from "@/services/supabase/wird";

export default function QuranReaderScreen() {
  const { session } = useAuth();
  const [pageIndex, setPageIndex] = useState(0);
  const [fontSize, setFontSize] = useState(24);
  const [bookmarked, setBookmarked] = useState(false);
  const [bookmarkFeedback, setBookmarkFeedback] = useState<string | null>(null);
  const page = mockQuranPages[pageIndex];

  const toggleBookmark = async () => {
    const next = !bookmarked;
    setBookmarked(next);
    setBookmarkFeedback(null);
    if (next && session?.user?.id) {
      const result = await upsertReadingBookmark({
        userId: session.user.id,
        pageNumber: page.page,
        surahName: page.surah,
        juzNumber: page.juz,
      });
      if (result.error) {
        setBookmarkFeedback(result.error);
      } else {
        setBookmarkFeedback(`Bookmark saved at page ${page.page}.`);
      }
    }
  };

  return <AuthGuard><AppScreen><View className="gap-5"><View className="flex-row items-center justify-between"><View><Text className="text-sm font-bold uppercase tracking-[2px] text-primary">Reading space</Text><Text className="text-3xl font-bold text-foreground">Quran reader</Text></View><IconButton icon={bookmarked ? "bookmark" : "bookmark-outline"} filled={bookmarked} accessibilityLabel="Bookmark page" onPress={() => void toggleBookmark()} /></View>{bookmarkFeedback ? <Text className="rounded-2xl bg-primary/10 p-3 text-xs font-bold text-primary">{bookmarkFeedback}</Text> : null}<View className="flex-row gap-2"><Pill label={`Page ${page.page}`} /><Pill label={`Juz ${page.juz}`} tone="accent" /><Pill label={page.surah} /></View><Card className="gap-6 bg-[#F8F3E9]"><View className="flex-row items-center justify-between"><Text className="text-sm font-bold text-primary">{page.surah}</Text><Text className="text-xs text-muted">Sample layout pending offline Quran asset</Text></View><View className="gap-5 border-y border-[#D8CCB9] py-7"><Text className="text-center text-xs font-bold uppercase tracking-[2px] text-[#9A8C78]">Sample reading layout</Text>{page.lines.map((line, index) => <View key={line} className="gap-2"><Text style={{ fontSize, lineHeight: fontSize * 1.75 }} className="text-center font-semibold text-[#2A302D]">{line}</Text><Text className="text-center text-xs text-[#9A8C78]">{index + 1}</Text></View>)}</View><Text className="text-center text-xs leading-5 text-[#817664]">Verified offline Quran text source will be bundled before production release. Bookmarks persist to Supabase.</Text></Card><View className="flex-row items-center justify-between rounded-2xl border border-border bg-surface p-3"><Pressable onPress={() => setFontSize((size) => Math.max(18, size - 2))} className="h-11 w-11 items-center justify-center rounded-xl bg-background"><Text className="font-bold text-foreground">A−</Text></Pressable><Text className="text-sm font-bold text-muted">Text size</Text><Pressable onPress={() => setFontSize((size) => Math.min(34, size + 2))} className="h-11 w-11 items-center justify-center rounded-xl bg-background"><Text className="font-bold text-foreground">A+</Text></Pressable></View><View className="flex-row gap-3"><PrimaryButton title="Previous" compact onPress={() => setPageIndex((index) => Math.max(0, index - 1))} /><PrimaryButton title="Next page" compact icon="arrow-forward" onPress={() => setPageIndex((index) => Math.min(mockQuranPages.length - 1, index + 1))} /></View><View className="flex-row items-center justify-center gap-3"><Ionicons name="information-circle-outline" size={16} color="#687076" /><Text className="text-xs text-muted">Page {pageIndex + 1} of {mockQuranPages.length} in this preview</Text></View></View></AppScreen></AuthGuard>;
}
