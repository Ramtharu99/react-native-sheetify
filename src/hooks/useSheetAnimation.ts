import { useCallback, useMemo } from 'react';
import {
  cancelAnimation,
  useDerivedValue,
  useSharedValue,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import type { DismissReason } from '../types/bottomSheet.types';
import { createAnimation } from '../utils/animations';
import type { AnimationConfig } from '../utils/animations';
import { getAnimatedIndex, maxOf, minOf } from '../utils/snapPoints';

export interface MoveOptions {
  height: number;
  index: number;
  velocity?: number;
  reason?: DismissReason;
  animated?: boolean;
}

export interface SheetAnimation {
  /** Height of the sheet. */
  position: SharedValue<number>;
  animatedIndex: SharedValue<number>;
  points: SharedValue<number[]>;
  /** Index the sheet is at or moving to. */
  targetIndex: SharedValue<number>;
  /**
   * Height the content is laid out for. It only changes when a movement starts
   * or ends, so the content is not laid out again on every frame.
   */
  layoutHeight: SharedValue<number>;
  /**
   * Height below which the sheet slides off the screen, instead of getting
   * shorter. That is the lowest snap point, except while the sheet grows
   * towards a new one, as its bottom edge has to stay in place then.
   */
  slideHeight: SharedValue<number>;
  isDragging: SharedValue<boolean>;
  /** Worklet. Starts moving the sheet. */
  moveTo: (options: MoveOptions) => void;
  /** Worklet. Hands the sheet over to the finger. */
  grab: () => void;
}

interface Options {
  config: AnimationConfig;
  onMoveStart: (index: number, reason?: DismissReason) => void;
  onMoveEnd: (index: number) => void;
}

export function useSheetAnimation({
  config,
  onMoveStart,
  onMoveEnd,
}: Options): SheetAnimation {
  const position = useSharedValue(0);
  const points = useSharedValue<number[]>([]);
  const targetIndex = useSharedValue(-1);
  const layoutHeight = useSharedValue(0);
  const slideHeight = useSharedValue(0);
  const isDragging = useSharedValue(false);
  const animatedIndex = useDerivedValue(() =>
    getAnimatedIndex(position.value, points.value)
  );

  const updateSlideHeight = useCallback(() => {
    'worklet';
    const current = position.value;
    const lowest = minOf(points.value);
    if (current <= 0) {
      slideHeight.value = lowest;
    } else if (current >= slideHeight.value) {
      slideHeight.value = Math.min(lowest, current);
    }
    // Otherwise it is sliding already, and would jump.
  }, [points, position, slideHeight]);

  const moveTo = useCallback(
    ({ height, index, velocity = 0, reason, animated = true }: MoveOptions) => {
      'worklet';
      targetIndex.value = index;
      updateSlideHeight();
      if (height > layoutHeight.value) {
        layoutHeight.value = height;
      }
      scheduleOnRN(onMoveStart, index, reason);

      const onFinish = (finished?: boolean) => {
        'worklet';
        // Interrupted by a drag or another movement, which will report instead.
        if (!finished) {
          return;
        }
        layoutHeight.value = height;
        updateSlideHeight();
        scheduleOnRN(onMoveEnd, index);
      };

      if (animated) {
        position.value = createAnimation(height, velocity, config, onFinish);
      } else {
        cancelAnimation(position);
        position.value = height;
        onFinish(true);
      }
    },
    [
      config,
      layoutHeight,
      onMoveEnd,
      onMoveStart,
      position,
      targetIndex,
      updateSlideHeight,
    ]
  );

  const grab = useCallback(() => {
    'worklet';
    cancelAnimation(position);
    updateSlideHeight();
    isDragging.value = true;
    layoutHeight.value = Math.max(layoutHeight.value, maxOf(points.value));
  }, [isDragging, layoutHeight, points, position, updateSlideHeight]);

  return useMemo(
    () => ({
      position,
      animatedIndex,
      points,
      targetIndex,
      layoutHeight,
      slideHeight,
      isDragging,
      moveTo,
      grab,
    }),
    [
      position,
      animatedIndex,
      points,
      targetIndex,
      layoutHeight,
      slideHeight,
      isDragging,
      moveTo,
      grab,
    ]
  );
}
