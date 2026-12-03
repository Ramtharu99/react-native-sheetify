import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { LayoutChangeEvent, StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import { getContentHeight } from '../utils/measurements';

const UNCONSTRAINED = 100000;

interface Props {
  children: ReactNode;
  style: StyleProp<ViewStyle>;
  /** Whether the sheet takes the height of its content. */
  isDynamic: boolean;
  layoutHeight: SharedValue<number>;
  bottomInset: number;
  limit: number;
  headerHeight: number;
  paddingVertical: number;
  onMeasure: (height: number) => void;
}

export function BottomSheetContent({
  children,
  style,
  isDynamic,
  layoutHeight,
  bottomInset,
  limit,
  headerHeight,
  paddingVertical,
  onMeasure,
}: Props) {
  const heightStyle = useAnimatedStyle(() => ({
    height: getContentHeight({
      layoutHeight: layoutHeight.value,
      limit,
      headerHeight,
      paddingVertical,
      bottomInset,
    }),
  }));

  // Dynamic content takes its own height, up to what fits on the screen. Past
  // that it is constrained, which is what makes a scrollable scroll.
  // There is nothing to constrain to until the screen has been measured.
  const measureStyle = useAnimatedStyle(() => ({
    maxHeight:
      limit > 0
        ? getContentHeight({
            layoutHeight: limit,
            limit,
            headerHeight,
            paddingVertical,
            bottomInset,
          })
        : UNCONSTRAINED,
  }));

  const handleLayout = (event: LayoutChangeEvent) =>
    onMeasure(event.nativeEvent.layout.height);

  return (
    <Animated.View
      style={[isDynamic ? styles.dynamicClip : styles.clip, heightStyle]}
    >
      {isDynamic ? (
        <Animated.View
          style={[styles.dynamic, style, measureStyle]}
          onLayout={handleLayout}
        >
          {children}
        </Animated.View>
      ) : (
        <View style={[styles.fill, style]}>{children}</View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  // Clips like `hidden`, but does not limit the height of its child. That is
  // needed here, as the height of this view follows from measuring that child.
  dynamicClip: { overflow: 'scroll' },
  fill: { flex: 1 },
  dynamic: { flexShrink: 0, minHeight: 1 },
});
