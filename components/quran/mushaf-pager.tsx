import { useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { Animated, Easing, PanResponder, Platform, View, type ViewStyle } from "react-native";

import {
  createStripTracker,
  dragOffset,
  mountedPageIndices,
  pageAfterSwipe,
  pageSlot,
  stripOffset,
} from "../../lib/quran/mushaf-pager";

type Props = {
  pageCount: number;
  selectedIndex: number;
  onSelectedIndexChange: (index: number) => void;
  renderPage: (index: number) => ReactNode;
};

const SETTLE_MS = 280;
// The native driver keeps the turn smooth while JavaScript is busy.
const USE_NATIVE_DRIVER = Platform.OS !== "web";
// Leave vertical gestures to the browser, but not horizontal ones, and stop a
// mouse drag from selecting the page text.
const webGestureStyle =
  Platform.OS === "web" ? ({ touchAction: "pan-y", userSelect: "none" } as unknown as ViewStyle) : null;

export function MushafPager({ pageCount, selectedIndex, onSelectedIndexChange, renderPage }: Props) {
  // Measured after mount, so statically rendered web HTML never carries a
  // zero-width layout that hydration would keep.
  const [width, setWidth] = useState(0);
  // One value moves the whole strip, so a release can never show a frame in
  // which two separate values are only half updated.
  const [offset] = useState(() => new Animated.Value(0));

  // Where the strip was last sent, to tell a swipe apart from any other change.
  const [tracker] = useState(() => createStripTracker(selectedIndex));

  // Opening, resizing and jumping to a page move the strip at once. A swipe has
  // already started its own animation, which must not be cut short.
  useLayoutEffect(() => {
    if (!tracker.needsMove(selectedIndex, width)) return;
    tracker.sentTo(selectedIndex, width);
    offset.setValue(stripOffset(selectedIndex, width));
  }, [offset, selectedIndex, tracker, width]);

  const panResponder = useMemo(() => {
    const isHorizontal = (dx: number, dy: number) => Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy);

    const follow = (dx: number) =>
      offset.setValue(stripOffset(selectedIndex, width) + dragOffset(dx, selectedIndex, pageCount));

    // The strip is already under the finger, so it just glides on from there.
    const settle = (target: number) => {
      Animated.timing(offset, {
        toValue: stripOffset(target, width),
        duration: SETTLE_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
      if (target !== selectedIndex) {
        tracker.sentTo(target, width);
        onSelectedIndexChange(target);
      }
    };

    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => isHorizontal(g.dx, g.dy),
      onMoveShouldSetPanResponderCapture: (_, g) => isHorizontal(g.dx, g.dy),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        // A new drag during a settle animation starts from the settled page.
        offset.stopAnimation();
        offset.setValue(stripOffset(selectedIndex, width));
      },
      onPanResponderMove: (_, g) => follow(g.dx),
      onPanResponderRelease: (_, g) => {
        const target = pageAfterSwipe({
          selectedIndex,
          pageCount,
          pageWidth: width,
          dx: g.dx,
          vx: g.vx,
        });
        settle(target);
      },
      onPanResponderTerminate: () => settle(selectedIndex),
    });
  }, [offset, onSelectedIndexChange, pageCount, selectedIndex, tracker, width]);

  return (
    <View
      testID="mushaf-pager"
      {...panResponder.panHandlers}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={[{ flex: 1, overflow: "hidden" }, webGestureStyle]}
    >
      <Animated.View style={{ flex: 1, transform: [{ translateX: offset }] }}>
        {/* Only nearby pages exist; memoized page content is not redrawn here. */}
        {(width > 0 ? mountedPageIndices(selectedIndex, pageCount) : []).map((index) => (
          <View
            key={index}
            accessibilityElementsHidden={index !== selectedIndex}
            importantForAccessibility={index === selectedIndex ? "auto" : "no-hide-descendants"}
            aria-hidden={index !== selectedIndex}
            // Each page is cached as one image on Android while it slides.
            renderToHardwareTextureAndroid
            // Equal `left` and `right` are immune to RTL left/right swapping,
            // and transforms are never mirrored.
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: 0,
              right: 0,
              transform: [{ translateX: pageSlot(index, width) }],
            }}
          >
            {renderPage(index)}
          </View>
        ))}
      </Animated.View>
    </View>
  );
}
