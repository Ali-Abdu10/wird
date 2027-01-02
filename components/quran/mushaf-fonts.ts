import * as Font from "expo-font";
import { useCallback, useEffect, useSyncExternalStore } from "react";

import { getMushafFontAsset, getMushafFontFamily, loadMushafPageData } from "../../lib/quran/mushaf-assets";
import { createMushafFontCache } from "../../lib/quran/mushaf-font-cache";

export const mushafFonts = createMushafFontCache({
  load: async (pageNumber) => {
    // A page is drawn only when both its text data and its font have arrived.
    await Promise.all([
      loadMushafPageData(pageNumber),
      Font.loadAsync({ [getMushafFontFamily(pageNumber)]: getMushafFontAsset(pageNumber) }),
    ]);
  },
  // On web a failed font stays registered and would count as loaded.
  discard: async (pageNumber) => {
    await Font.unloadAsync(getMushafFontFamily(pageNumber));
  },
});

export function useMushafPageFont(pageNumber: number) {
  const getStatus = () => mushafFonts.status(pageNumber);
  const status = useSyncExternalStore(mushafFonts.subscribe, getStatus, getStatus);

  useEffect(() => {
    void mushafFonts.ensure(pageNumber);
  }, [pageNumber]);

  const retry = useCallback(() => void mushafFonts.retry(pageNumber), [pageNumber]);

  return { status, retry };
}
