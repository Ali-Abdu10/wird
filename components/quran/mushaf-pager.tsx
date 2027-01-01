import { useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { Animated, PanResponder, Platform, View, type ViewStyle } from "react-native";

import { dragOffset, pageAfterSwipe, pageSlot, stripOffset } from "../../lib/quran/mushaf-pager";

type Props = {
  pageCount: number;
  selectedIndex: number;
  onSelectedIndexChange: (index: number) => void;
  renderPage: (index: number) => ReactNode;
};

const SETTLE_MS = 220;
// Leave vertical gestures to the browser, but not horizontal ones, and stop a
// mouse drag from selecting the page text.
const webGestureStyle =
  Platform.OS === "web" ? ({ touchAction: "pan-y", userSelect: "none" } as unknown as ViewStyle) : null;

export function MushafPager({ pageCount, selectedIndex, onSelectedIndexChange, renderPage }: Props) {
  // Measured after mount, so statically rendered web HTML never carries a
  // zero-width layout that hydration would keep.
  const [width, setWidth] = useState(0);
  const [position] = useState(() => new Animated.Value(0));
  const [drag] = useState(() => new Animated.Value(0));

  // Opening and resizing jump straight to the selected page.
  useLayoutEffect(() => {
    drag.setValue(0);
    position.setValue(stripOffset(selectedIndex, width));
    // Page turns are animated by `settle`; this only reacts to size changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width]);

  const panResponder = useMemo(() => {
    const isHorizontal = (dx: number, dy: number) => Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy);

    const settle = (target: number, dx: number) => {
      // Fold the finger movement into the position so nothing jumps.
      position.setValue(stripOffset(selectedIndex, width) + dx);
      drag.setValue(0);
      Animated.timing(position, {
        toValue: stripOffset(target, width),
        duration: SETTLE_MS,
        useNativeDriver: false,
      }).start();
      if (target !== selectedIndex) onSelectedIndexChange(target);
    };

    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => isHorizontal(g.dx, g.dy),
      onMoveShouldSetPanResponderCapture: (_, g) => isHorizontal(g.dx, g.dy),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        // A new drag during a settle animation starts from the settled page.
        position.stopAnimation();
        position.setValue(stripOffset(selectedIndex, width));
      },
      onPanResponderMove: (_, g) => drag.setValue(dragOffset(g.dx, selectedIndex, pageCount)),
      onPanResponderRelease: (_, g) => {
        const target = pageAfterSwipe({
          selectedIndex,
          pageCount,
          pageWidth: width,
          dx: g.dx,
          vx: g.vx,
        });
        settle(target, dragOffset(g.dx, selectedIndex, pageCount));
      },
      onPanResponderTerminate: (_, g) =>
        settle(selectedIndex, dragOffset(g.dx, selectedIndex, pageCount)),
    });
  }, [drag, onSelectedIndexChange, pageCount, position, selectedIndex, width]);

  const translateX = useMemo(() => Animated.add(position, drag), [drag, position]);

  return (
    <View
      testID="mushaf-pager"
      {...panResponder.panHandlers}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={[{ flex: 1, overflow: "hidden" }, webGestureStyle]}
    >
      {width > 0
        ? Array.from({ length: pageCount }, (_, index) => (
            <Animated.View
              key={index}
              accessibilityElementsHidden={index !== selectedIndex}
              importantForAccessibility={index === selectedIndex ? "auto" : "no-hide-descendants"}
              aria-hidden={index !== selectedIndex}
              // Equal `left` and `right` are immune to RTL left/right swapping,
              // and transforms are never mirrored.
              style={{
                position: "absolute",
                top: 0,
                bottom: 0,
                left: 0,
                right: 0,
                transform: [{ translateX: Animated.add(translateX, pageSlot(index, width)) }],
              }}
            >
              {renderPage(index)}
            </Animated.View>
          ))
        : null}
    </View>
  );
}
