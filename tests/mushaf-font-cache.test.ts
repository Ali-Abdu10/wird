import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";

import { createMushafFontCache } from "../lib/quran/mushaf-font-cache";
import { createStripTracker, mountedPageIndices } from "../lib/quran/mushaf-pager";

function setup() {
  const requests: { page: number; resolve: () => void; reject: (error: Error) => void }[] = [];
  const load = vi.fn(
    (page: number) =>
      new Promise<void>((resolve, reject) => requests.push({ page, resolve, reject })),
  );
  const discard = vi.fn(async () => {});
  return { requests, load, discard, cache: createMushafFontCache({ load, discard }) };
}

describe("Mushaf page font cache", () => {
  it("is ready only after the load succeeds", async () => {
    const { cache, requests } = setup();
    const done = cache.ensure(4);
    expect(cache.status(4)).toBe("loading");
    requests[0].resolve();
    await done;
    expect(cache.status(4)).toBe("ready");
  });

  it("requests each font once, during and after loading", async () => {
    const { cache, requests, load } = setup();
    const first = cache.ensure(100);
    const second = cache.ensure(100);
    requests[0].resolve();
    await Promise.all([first, second]);
    await cache.ensure(100);
    await cache.retry(100);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("stays failed until retried, then discards the failed attempt and loads again", async () => {
    const { cache, requests, load, discard } = setup();
    const done = cache.ensure(7);
    requests[0].reject(new Error("offline"));
    await done;
    await cache.ensure(7);
    expect(cache.status(7)).toBe("error");
    expect(load).toHaveBeenCalledTimes(1);

    const retried = cache.retry(7);
    const repeated = cache.retry(7);
    expect(cache.status(7)).toBe("loading");
    await vi.waitFor(() => expect(requests).toHaveLength(2));
    requests[1].resolve();
    await Promise.all([retried, repeated]);
    expect(discard).toHaveBeenCalledTimes(1);
    expect(load).toHaveBeenCalledTimes(2);
    expect(cache.status(7)).toBe("ready");
  });

  it("tells subscribers about changes until they leave", async () => {
    const { cache, requests } = setup();
    const listener = vi.fn();
    const leave = cache.subscribe(listener);
    const done = cache.ensure(2);
    requests[0].resolve();
    await done;
    expect(listener).toHaveBeenCalledTimes(2);
    leave();
    void cache.ensure(3);
    expect(listener).toHaveBeenCalledTimes(2);
  });
});

describe("Mushaf page window", () => {
  it("mounts at most the current page and its neighbours out of 604", () => {
    expect(mountedPageIndices(0, 604)).toEqual([0, 1]);
    expect(mountedPageIndices(299, 604)).toEqual([298, 299, 300]);
    expect(mountedPageIndices(603, 604)).toEqual([602, 603]);
  });

  it("moves the strip for a jump or resize but not again after a swipe", () => {
    const tracker = createStripTracker(0);
    expect(tracker.needsMove(0, 360)).toBe(true);
    tracker.sentTo(0, 360);
    expect(tracker.needsMove(99, 360)).toBe(true);
    expect(tracker.needsMove(0, 770)).toBe(true);
    tracker.sentTo(1, 360);
    expect(tracker.needsMove(1, 360)).toBe(false);
  });

  it("registers and renders a page font under the same family name", () => {
    const read = (path: string) => readFileSync(join(__dirname, "..", path), "utf8");
    expect(read("components/quran/mushaf-fonts.ts")).toContain("[getMushafFontFamily(pageNumber)]");
    expect(read("components/quran/mushaf-page.tsx")).toContain(
      "fontFamily={getMushafFontFamily(pageNumber)}",
    );
  });
});
