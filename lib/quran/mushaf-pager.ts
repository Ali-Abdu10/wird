/**
 * Page-turn geometry for the Mushaf reader.
 *
 * The Mushaf is always right-to-left, like the printed book: page index 0 is
 * the right-most page and every following page sits one viewport to its LEFT.
 * Nothing here takes the app language or device direction as input, and no
 * scroll offset is involved (scroll offsets are mirrored differently by
 * Android and by browsers in RTL).
 */

/** Share of the page width a slow drag must cover to turn the page. */
const DISTANCE_THRESHOLD = 0.25;
/** Release velocity (px/ms) that turns the page even after a short drag. */
const VELOCITY_THRESHOLD = 0.3;
/** How much of the drag is followed past the first or last page. */
const EDGE_RESISTANCE = 0.25;

export function clampPageIndex(index: number, pageCount: number) {
  return Math.max(0, Math.min(pageCount - 1, index));
}

/** Pages worth mounting: the one on screen and those one swipe away. */
export function mountedPageIndices(selectedIndex: number, pageCount: number) {
  return [selectedIndex - 1, selectedIndex, selectedIndex + 1].filter(
    (index) => index >= 0 && index < pageCount,
  );
}

/**
 * Remembers where the strip was last sent, to tell a swipe (which animates
 * itself) apart from a jump or resize (which must move the strip at once).
 */
export function createStripTracker(index: number) {
  let last = { index, width: 0 };
  return {
    sentTo(nextIndex: number, width: number) {
      last = { index: nextIndex, width };
    },
    needsMove: (nextIndex: number, width: number) =>
      nextIndex !== last.index || width !== last.width,
  };
}

/** Horizontal position of the whole page strip when `selectedIndex` is shown. */
export function stripOffset(selectedIndex: number, pageWidth: number) {
  return selectedIndex * pageWidth;
}

/** Fixed position of a page inside the strip: later pages are further left. */
export function pageSlot(pageIndex: number, pageWidth: number) {
  return pageIndex === 0 ? 0 : -pageIndex * pageWidth;
}

/** Finger movement to apply while dragging, with resistance at both ends. */
export function dragOffset(dx: number, selectedIndex: number, pageCount: number) {
  const pastFirst = selectedIndex === 0 && dx < 0;
  const pastLast = selectedIndex === pageCount - 1 && dx > 0;
  return pastFirst || pastLast ? dx * EDGE_RESISTANCE : dx;
}

/**
 * Page to settle on after a release. A positive `dx` means the finger moved to
 * the right, which pulls in the next page from the left.
 */
export function pageAfterSwipe({
  selectedIndex,
  pageCount,
  pageWidth,
  dx,
  vx,
}: {
  selectedIndex: number;
  pageCount: number;
  pageWidth: number;
  dx: number;
  vx: number;
}) {
  const flicked = Math.abs(vx) >= VELOCITY_THRESHOLD && Math.sign(vx) === Math.sign(dx);
  const draggedFar = Math.abs(dx) >= pageWidth * DISTANCE_THRESHOLD;
  const step = flicked || draggedFar ? Math.sign(dx) : 0;
  return clampPageIndex(selectedIndex + step, pageCount);
}
