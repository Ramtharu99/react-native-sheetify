import { useMemo } from 'react';
import { Gesture } from 'react-native-gesture-handler';
import { useSharedValue } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { DEFAULT_GESTURE } from '../constants/defaults';
import type { SheetGestureConfig } from '../types/bottomSheet.types';
import {
  applyDragLimits,
  maxOf,
  minOf,
  resolveReleaseIndex,
} from '../utils/snapPoints';
import type { SheetAnimation } from './useSheetAnimation';

interface Options {
  animation: SheetAnimation;
  config: SheetGestureConfig | undefined;
  canClose: boolean;
  enableHandlePanning: boolean;
  enableHeaderPanning: boolean;
  enableContentPanning: boolean;
  isTouchingScrollable: SharedValue<boolean>;
  activeScrollOffset: SharedValue<number>;
  onDragStart: () => void;
  onSnap: () => void;
}

/** Named differently in versions 2 and 3 of Gesture Handler. */
export type SheetPanGesture = ReturnType<typeof Gesture.Pan>;

export interface SheetGestures {
  handle: SheetPanGesture;
  header: SheetPanGesture;
  content: SheetPanGesture;
}

export function useSheetGestures({
  animation,
  config,
  canClose,
  enableHandlePanning,
  enableHeaderPanning,
  enableContentPanning,
  isTouchingScrollable,
  activeScrollOffset,
  onDragStart,
  onSnap,
}: Options): SheetGestures {
  const touchX = useSharedValue(0);
  const touchY = useSharedValue(0);
  const isDecided = useSharedValue(false);
  const startPosition = useSharedValue(0);
  const startTranslation = useSharedValue(0);

  // Read one by one, so an inline `gesture` object does not rebuild anything.
  const sensitivity = config?.sensitivity ?? DEFAULT_GESTURE.sensitivity;
  const activationDistance =
    config?.activationDistance ?? DEFAULT_GESTURE.activationDistance;
  const closeThreshold =
    config?.closeThreshold ?? DEFAULT_GESTURE.closeThreshold;
  const velocityThreshold =
    config?.velocityThreshold ?? DEFAULT_GESTURE.velocityThreshold;
  const enableOverDrag =
    config?.enableOverDrag ?? DEFAULT_GESTURE.enableOverDrag;

  return useMemo(() => {
    const { position, points, targetIndex, isDragging, moveTo, grab } =
      animation;

    const createPan = (isContent: boolean, enabled: boolean) =>
      Gesture.Pan()
        .enabled(enabled)
        // Whether a touch drags the sheet or scrolls depends on its direction
        // and on the scroll offset, so it is decided on the first movement.
        .manualActivation(true)
        .onTouchesDown((event) => {
          'worklet';
          const touch = event.allTouches[0];
          if (touch && event.numberOfTouches === 1) {
            touchX.value = touch.absoluteX;
            touchY.value = touch.absoluteY;
            isDecided.value = false;
          }
        })
        .onTouchesMove((event, manager) => {
          'worklet';
          const touch = event.allTouches[0];
          if (!touch || isDecided.value) {
            return;
          }
          const x = touch.absoluteX - touchX.value;
          const y = touch.absoluteY - touchY.value;
          if (Math.max(Math.abs(x), Math.abs(y)) < activationDistance) {
            return;
          }
          isDecided.value = true;

          const isHorizontal = Math.abs(x) > Math.abs(y);
          const isScroll =
            isContent &&
            isTouchingScrollable.value &&
            (y < 0
              ? position.value >= maxOf(points.value) - 1
              : activeScrollOffset.value > 0);
          if (isHorizontal || isScroll) {
            manager.fail();
          } else {
            manager.activate();
          }
        })
        .onStart((event) => {
          'worklet';
          grab();
          startPosition.value = position.value;
          startTranslation.value = event.translationY;
          scheduleOnRN(onDragStart);
        })
        .onUpdate((event) => {
          'worklet';
          const distance =
            (event.translationY - startTranslation.value) * sensitivity;
          position.value = applyDragLimits(
            startPosition.value - distance,
            canClose ? 0 : minOf(points.value),
            maxOf(points.value),
            enableOverDrag
          );
        })
        .onEnd((event) => {
          'worklet';
          isDragging.value = false;
          const index = resolveReleaseIndex({
            position: position.value,
            velocityY: event.velocityY,
            points: points.value,
            canClose,
            closeThreshold,
            velocityThreshold,
          });
          if (index >= 0 && index !== targetIndex.value) {
            scheduleOnRN(onSnap);
          }
          moveTo({
            index,
            height: index < 0 ? 0 : points.value[index]!,
            velocity: -event.velocityY,
            reason: index < 0 ? 'swipe' : undefined,
          });
        })
        .onFinalize(() => {
          'worklet';
          if (isContent) {
            isTouchingScrollable.value = false;
          }
        });

    return {
      handle: createPan(false, enableHandlePanning),
      header: createPan(false, enableHeaderPanning),
      content: createPan(true, enableContentPanning),
    };
  }, [
    animation,
    sensitivity,
    activationDistance,
    closeThreshold,
    velocityThreshold,
    enableOverDrag,
    canClose,
    enableHandlePanning,
    enableHeaderPanning,
    enableContentPanning,
    isTouchingScrollable,
    activeScrollOffset,
    onDragStart,
    onSnap,
    touchX,
    touchY,
    isDecided,
    startPosition,
    startTranslation,
  ]);
}
