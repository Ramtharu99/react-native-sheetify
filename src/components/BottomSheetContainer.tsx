import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import { BACKGROUND_BLEED } from '../constants/defaults';
import type { ContainerStyles } from '../utils/measurements';
import { clamp, minOf } from '../utils/snapPoints';

interface Props {
  children: ReactNode;
  styles: ContainerStyles;
  backgroundComponent: ReactElement | undefined;
  horizontalAlignment: 'left' | 'center' | 'right';
  position: SharedValue<number>;
  points: SharedValue<number[]>;
  keyboardHeight: SharedValue<number>;
  liftsWithKeyboard: boolean;
  /** Tallest the sheet can be. */
  limit: number;
  bottomInset: number;
  bottomOffset: number;
  accessibilityLabel: string | undefined;
  testID: string | undefined;
}

const ALIGNMENT = {
  left: 'flex-start',
  center: 'center',
  right: 'flex-end',
} as const;

/** Positions the sheet and draws its background. */
export function BottomSheetContainer({
  children,
  styles: container,
  backgroundComponent,
  horizontalAlignment,
  position,
  points,
  keyboardHeight,
  liftsWithKeyboard,
  limit,
  bottomInset,
  bottomOffset,
  accessibilityLabel,
  testID,
}: Props) {
  const isFloating = bottomOffset > 0;

  const frameStyle = useAnimatedStyle(() => {
    const lowest = minOf(points.value);
    const current = position.value;
    const progress = lowest > 0 ? clamp(current / lowest, 0, 1) : 0;
    const lift = liftsWithKeyboard
      ? Math.max(0, keyboardHeight.value - bottomInset) * progress
      : 0;
    const height = Math.min(current + lift, Math.max(current, limit));
    const opacity = current > 0 ? 1 : 0;

    if (isFloating) {
      // The bottom edge is visible, so the sheet has to change height. Below
      // the lowest snap point it slides off the screen instead.
      return {
        opacity,
        height: Math.max(height, lowest),
        transform: [{ translateY: (1 - progress) * (lowest + bottomOffset) }],
      };
    }
    // The sheet is as tall as it can get and only moves, which needs no layout.
    return {
      opacity,
      height: limit,
      transform: [{ translateY: limit - height }],
    };
  });

  const { width, maxWidth } = container.frame;
  const sizeStyle: ViewStyle =
    width === undefined && maxWidth !== undefined
      ? { width: '100%' }
      : { alignSelf: width === undefined ? 'stretch' : undefined };

  const bleedStyle: StyleProp<ViewStyle> = !isFloating && {
    bottom: -BACKGROUND_BLEED,
  };

  return (
    <View
      style={[
        styles.alignment,
        {
          alignItems: ALIGNMENT[horizontalAlignment],
          paddingBottom: bottomOffset,
        },
      ]}
      pointerEvents="box-none"
    >
      <Animated.View
        testID={testID}
        accessibilityLabel={accessibilityLabel}
        style={[sizeStyle, container.frame, frameStyle]}
      >
        <View
          style={[
            styles.background,
            isFloating && styles.floating,
            container.background,
            bleedStyle,
          ]}
        />
        <View
          style={[
            styles.clip,
            isFloating && styles.floating,
            container.clip,
            {
              paddingTop: container.paddingTop,
              paddingBottom: container.paddingBottom,
            },
          ]}
        >
          {backgroundComponent && (
            <View style={StyleSheet.absoluteFill} pointerEvents="none">
              {backgroundComponent}
            </View>
          )}
          {children}
        </View>
      </Animated.View>
    </View>
  );
}

const RADIUS = 20;

const styles = StyleSheet.create({
  alignment: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'flex-end',
  },
  background: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: RADIUS,
    borderTopRightRadius: RADIUS,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 16,
  },
  clip: {
    flex: 1,
    overflow: 'hidden',
    borderTopLeftRadius: RADIUS,
    borderTopRightRadius: RADIUS,
  },
  floating: {
    borderBottomLeftRadius: RADIUS,
    borderBottomRightRadius: RADIUS,
  },
});
