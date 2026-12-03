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
  /** Worklet. Height added to the sheet while the keyboard is open. */
  keyboardHeight: SharedValue<number>;
  liftsWithKeyboard: boolean;
  bottomInset: number;
  limit: number;
  headerHeight: number;
  paddingVertical: number;
  onMeasure: (height: number) => void;
  onFocus: () => void;
}

export function BottomSheetContent({
  children,
  style,
  isDynamic,
  layoutHeight,
  keyboardHeight,
  liftsWithKeyboard,
  bottomInset,
  limit,
  headerHeight,
  paddingVertical,
  onMeasure,
  onFocus,
}: Props) {
  const heightStyle = useAnimatedStyle(() => ({
    height: getContentHeight({
      layoutHeight: layoutHeight.value,
      lift: liftsWithKeyboard
        ? Math.max(0, keyboardHeight.value - bottomInset)
        : 0,
      limit,
      headerHeight,
      paddingVertical,
      bottomSpace: Math.max(keyboardHeight.value, bottomInset),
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
            lift: 0,
            limit,
            headerHeight,
            paddingVertical,
            bottomSpace: Math.max(keyboardHeight.value, bottomInset),
          })
        : UNCONSTRAINED,
  }));

  const handleLayout = (event: LayoutChangeEvent) =>
    onMeasure(event.nativeEvent.layout.height);

  return (
    <Animated.View
      style={[isDynamic ? styles.dynamicClip : styles.clip, heightStyle]}
      onFocus={onFocus}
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
