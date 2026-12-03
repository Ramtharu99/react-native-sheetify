import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import type {
  SheetBackdropConfig,
  SheetBackdropRenderProps,
  SheetSlot,
} from '../types/bottomSheet.types';
import { clamp } from '../utils/snapPoints';
import { Slot } from './Slot';

interface Props {
  config: SheetBackdropConfig | undefined;
  component: SheetSlot<SheetBackdropRenderProps> | undefined;
  renderProps: SheetBackdropRenderProps;
  slideHeight: SharedValue<number>;
  defaultOpacity: number;
  closeOnPress: boolean;
  closeOnSwipe: boolean;
  testID?: string;
}

const SWIPE_DISTANCE = 40;

export function BottomSheetBackdrop({
  config,
  component,
  renderProps,
  slideHeight,
  defaultOpacity,
  closeOnPress,
  closeOnSwipe,
  testID,
}: Props) {
  const { animatedPosition, onPress } = renderProps;

  const swipe = useMemo(
    () =>
      Gesture.Pan()
        .enabled(closeOnSwipe)
        .activeOffsetY(12)
        .onEnd((event) => {
          'worklet';
          if (event.translationY > SWIPE_DISTANCE) {
            scheduleOnRN(onPress);
          }
        }),
    [closeOnSwipe, onPress]
  );

  const fadeStyle = useAnimatedStyle(() => {
    const lowest = slideHeight.value;
    return {
      opacity: lowest > 0 ? clamp(animatedPosition.value / lowest, 0, 1) : 0,
    };
  });

  if (component) {
    return <Slot content={component} props={renderProps} />;
  }

  return (
    <GestureDetector gesture={swipe}>
      <Animated.View style={[StyleSheet.absoluteFill, fadeStyle]}>
        {config?.blurComponent}
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: config?.color ?? '#000000',
              opacity: config?.opacity ?? defaultOpacity,
            },
            config?.style,
          ]}
        />
        <Pressable
          testID={testID}
          style={StyleSheet.absoluteFill}
          onPress={closeOnPress ? onPress : undefined}
          accessible={closeOnPress}
          accessibilityRole="button"
          accessibilityLabel={
            config?.accessibilityLabel ?? 'Close bottom sheet'
          }
        />
      </Animated.View>
    </GestureDetector>
  );
}
