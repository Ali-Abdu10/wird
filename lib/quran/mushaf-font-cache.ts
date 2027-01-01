/**
 * Loading state of the 604 per-page Mushaf fonts.
 *
 * A page's glyph codes are unreadable in any other font, so a page may only be
 * drawn once its own font reports "ready". Each font is requested once; a
 * failed one stays failed until the reader asks to retry.
 */
export type MushafFontStatus = "loading" | "ready" | "error";

export function createMushafFontCache({
  load,
  discard,
}: {
  load: (pageNumber: number) => Promise<void>;
  /** Forgets a failed attempt, so that the next load really fetches again. */
  discard: (pageNumber: number) => Promise<void>;
}) {
  const states = new Map<number, MushafFontStatus>();
  const pending = new Map<number, Promise<void>>();
  const listeners = new Set<() => void>();

  const setStatus = (pageNumber: number, status: MushafFontStatus) => {
    states.set(pageNumber, status);
    listeners.forEach((listener) => listener());
  };

  const start = (pageNumber: number, before?: () => Promise<void>) => {
    setStatus(pageNumber, "loading");
    const request = (async () => {
      try {
        if (before) await before();
        await load(pageNumber);
        setStatus(pageNumber, "ready");
      } catch {
        setStatus(pageNumber, "error");
      } finally {
        pending.delete(pageNumber);
      }
    })();
    pending.set(pageNumber, request);
    return request;
  };

  return {
    status: (pageNumber: number): MushafFontStatus => states.get(pageNumber) ?? "loading",
    ensure(pageNumber: number) {
      const inFlight = pending.get(pageNumber);
      if (inFlight) return inFlight;
      return states.has(pageNumber) ? Promise.resolve() : start(pageNumber);
    },
    retry(pageNumber: number) {
      if (states.get(pageNumber) !== "error") return this.ensure(pageNumber);
      // A platform that cannot unload has nothing cached to forget.
      return start(pageNumber, () => discard(pageNumber).catch(() => undefined));
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
