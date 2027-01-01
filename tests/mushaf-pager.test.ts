import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { dragOffset, pageAfterSwipe, pageSlot, stripOffset } from "../lib/quran/mushaf-pager";

const PAGE_COUNT = 3;
const WIDTH = 390;
const SWIPE = 200;

/** Where a page's left edge is on screen when `selectedIndex` is shown. */
const screenX = (pageIndex: number, selectedIndex: number, width = WIDTH) =>
  stripOffset(selectedIndex, width) + pageSlot(pageIndex, width);

const turn = (selectedIndex: number, dx: number, vx = 0) =>
  pageAfterSwipe({ selectedIndex, pageCount: PAGE_COUNT, pageWidth: WIDTH, dx, vx });

describe("Mushaf page order", () => {
  it("opens on page 1 with page 2 to its left and page 3 further left", () => {
    expect([0, 1, 2].map((page) => screenX(page, 0))).toEqual([0, -WIDTH, -2 * WIDTH]);
  });

  it.each([320, 390, 844, 1280])("keeps order and selected page at width %i", (width) => {
    for (const selected of [0, 1, 2]) {
      expect(screenX(selected, selected, width)).toBe(0);
      expect([0, 1, 2].map((page) => screenX(page, selected, width))).toEqual(
        [0, 1, 2].map((page) => (selected - page) * width),
      );
    }
  });
});

describe("Mushaf page turning", () => {
  it("goes forward when the finger moves right, pulling the left page in", () => {
    expect(turn(0, SWIPE)).toBe(1);
    expect(turn(1, SWIPE)).toBe(2);
  });

  it("goes back when the finger moves left", () => {
    expect(turn(2, -SWIPE)).toBe(1);
    expect(turn(1, -SWIPE)).toBe(0);
  });

  it("does not move past the first or last page", () => {
    expect(turn(0, -SWIPE)).toBe(0);
    expect(turn(2, SWIPE)).toBe(2);
    expect(dragOffset(-100, 0, PAGE_COUNT)).toBe(-25);
    expect(dragOffset(100, PAGE_COUNT - 1, PAGE_COUNT)).toBe(25);
    expect(dragOffset(100, 0, PAGE_COUNT)).toBe(100);
  });

  it("stays on the page after a short slow drag and turns after a short flick", () => {
    expect(turn(1, 40)).toBe(1);
    expect(turn(1, 40, 0.5)).toBe(2);
    expect(turn(1, -40, -0.5)).toBe(0);
    // A flick back against the drag direction does not turn the page.
    expect(turn(1, 40, -0.5)).toBe(1);
  });
});

describe("Mushaf pager independence from language and scroll direction", () => {
  const read = (path: string) => readFileSync(join(__dirname, "..", path), "utf8");

  it("does not read the interface language or device direction", () => {
    for (const path of ["lib/quran/mushaf-pager.ts", "components/quran/mushaf-pager.tsx"]) {
      expect(read(path)).not.toMatch(/isRTL|useLocalization|I18nManager/);
    }
  });

  it("is the only paging mechanism in the preview screen", () => {
    const screen = read("app/quran/mushaf-poc.tsx");
    expect(screen).toContain("<MushafPager");
    expect(screen).not.toMatch(/FlatList|ScrollView|inverted|initialScrollIndex/);
    expect(screen).toContain("TOTAL_MUSHAF_PAGES");
    expect(screen).toContain("mushaf-page-jump");
    expect(screen).not.toContain("PREVIEW_PAGES");
  });
});
