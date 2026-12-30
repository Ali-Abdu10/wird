import {
  clampQuranPosition,
  getFullBookmarkFields,
  getJuzForPosition,
  getPageForPosition,
  getSurahMeta,
} from "./metadata";
import type { GroupWirdPlan, ReadingBookmark } from "../../types/domain";

export type LocalBookmarkRecord = {
  surahNumber: number;
  ayahNumber: number;
  surahName: string;
  pageNumber: number;
  juzNumber: number;
  updatedAt: string;
  synced: boolean;
};

/**
 * Parses either the unified bookmark payload or legacy `{ surahNumber, ayahNumber }`
 * payloads stored before P2.
 */
export function parseLocalBookmark(raw: string | null): LocalBookmarkRecord | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<LocalBookmarkRecord>;
    const surahNumber = Number(parsed.surahNumber);
    if (!Number.isFinite(surahNumber) || surahNumber < 1 || surahNumber > 114) {
      return null;
    }
    const ayahNumber = Number(parsed.ayahNumber ?? 1);
    const fields = getFullBookmarkFields(surahNumber, ayahNumber);
    return {
      ...fields,
      updatedAt:
        typeof parsed.updatedAt === "string" && parsed.updatedAt.trim()
          ? parsed.updatedAt
          : new Date(0).toISOString(),
      synced: Boolean(parsed.synced),
    };
  } catch {
    return null;
  }
}

export function buildLocalBookmark(
  surahNumber: number,
  ayahNumber: number,
  options?: { updatedAt?: string; synced?: boolean },
): LocalBookmarkRecord {
  const fields = getFullBookmarkFields(surahNumber, ayahNumber);
  return {
    ...fields,
    updatedAt: options?.updatedAt ?? new Date().toISOString(),
    synced: options?.synced ?? false,
  };
}

export function remoteToLocalBookmark(remote: ReadingBookmark): LocalBookmarkRecord {
  const pos = clampQuranPosition(remote.surahNumber, remote.ayahNumber);
  const surah = getSurahMeta(pos.surahNumber);
  return {
    surahNumber: pos.surahNumber,
    ayahNumber: pos.ayahNumber,
    surahName: remote.surahName?.trim() || surah.name,
    pageNumber: remote.pageNumber || getPageForPosition(pos.surahNumber, pos.ayahNumber),
    juzNumber: remote.juzNumber || getJuzForPosition(pos.surahNumber, pos.ayahNumber),
    updatedAt: remote.updatedAt,
    synced: true,
  };
}

export type BookmarkSyncDecision =
  | { action: "none" }
  | { action: "use_remote"; bookmark: LocalBookmarkRecord }
  | { action: "push_local"; bookmark: LocalBookmarkRecord };

/**
 * Pure conflict-resolution rule for offline-first bookmark sync.
 * Newer ISO timestamp wins; ties keep local to avoid jarring jumps.
 */
export function resolveBookmarkSync(
  local: LocalBookmarkRecord | null,
  remote: ReadingBookmark | null,
): BookmarkSyncDecision {
  if (!local && !remote) return { action: "none" };
  if (!local && remote) {
    return { action: "use_remote", bookmark: remoteToLocalBookmark(remote) };
  }
  if (local && !remote) {
    return { action: "push_local", bookmark: local };
  }
  const localMs = Date.parse(local!.updatedAt);
  const remoteMs = Date.parse(remote!.updatedAt);
  const safeLocal = Number.isFinite(localMs) ? localMs : 0;
  const safeRemote = Number.isFinite(remoteMs) ? remoteMs : 0;
  if (safeRemote > safeLocal) {
    return { action: "use_remote", bookmark: remoteToLocalBookmark(remote!) };
  }
  if (!local!.synced || safeLocal > safeRemote) {
    return { action: "push_local", bookmark: local! };
  }
  return { action: "none" };
}

/**
 * Computes a human-readable target range hint for a group's active wird plan
 * starting from the reader's current position (or page/juz).
 */
export function describeWirdTargetHint(
  plan: Pick<GroupWirdPlan, "unitType" | "targetAmount" | "startReference">,
  currentSurah: number,
  currentAyah: number,
  isAr: boolean,
): string {
  const page = getPageForPosition(currentSurah, currentAyah);
  const juz = getJuzForPosition(currentSurah, currentAyah);
  switch (plan.unitType) {
    case "pages": {
      const endPage = Math.min(604, page + plan.targetAmount - 1);
      return isAr
        ? `نطاق مقترح: ص ${page}–${endPage} (الجزء ${juz})`
        : `Suggested range: p. ${page}–${endPage} (Juz ${juz})`;
    }
    case "juz": {
      const endJuz = Math.min(30, juz + plan.targetAmount - 1);
      return isAr
        ? endJuz === juz
          ? `نطاق مقترح: الجزء ${juz}`
          : `نطاق مقترح: الأجزاء ${juz}–${endJuz}`
        : endJuz === juz
          ? `Suggested range: Juz ${juz}`
          : `Suggested range: Juz ${juz}–${endJuz}`;
    }
    case "surah": {
      const surah = getSurahMeta(currentSurah);
      const endSurahNum = Math.min(114, currentSurah + plan.targetAmount - 1);
      const endSurah = getSurahMeta(endSurahNum);
      return isAr
        ? endSurahNum === currentSurah
          ? `سورة ${surah.name} (${surah.ayahs} آية)`
          : `من سورة ${surah.name} إلى ${endSurah.name}`
        : endSurahNum === currentSurah
          ? `Surah ${surah.tname} (${surah.ayahs} ayahs)`
          : `Surah ${surah.tname} to ${endSurah.tname}`;
    }
    case "ayahs": {
      const endAyah = currentAyah + plan.targetAmount - 1;
      const surah = getSurahMeta(currentSurah);
      const clampedEnd = Math.min(surah.ayahs, endAyah);
      const overflow = endAyah > surah.ayahs ? endAyah - surah.ayahs : 0;
      if (isAr) {
        return overflow > 0
          ? `من الآية ${currentAyah} حتى نهاية ${surah.name} (+${overflow} آية من التالية)`
          : `الآيات ${currentAyah}–${clampedEnd} من سورة ${surah.name}`;
      }
      return overflow > 0
        ? `Ayah ${currentAyah} to end of ${surah.tname} (+${overflow} into next)`
        : `Ayahs ${currentAyah}–${clampedEnd} in ${surah.tname}`;
    }
  }
}
