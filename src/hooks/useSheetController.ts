import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { scheduleOnUI } from 'react-native-worklets';
import type {
  DismissReason,
  SheetMethods,
  SheetSize,
  SmartBottomSheetProps,
} from '../types/bottomSheet.types';
import type { AnimationConfig } from '../utils/animations';
import { sheetStack } from '../utils/sheetStack';
import {
  clamp,
  CLOSED_INDEX,
  findNearestIndex,
  maxOf,
  minOf,
  resolveSize,
} from '../utils/snapPoints';
import { useEvent } from './useEvent';
import { useSheetAnimation } from './useSheetAnimation';

/** Where the sheet should be: a snap point, or any other height. */
interface Target {
  index: number;
  size?: SheetSize;
}

const CLOSED: Target = { index: CLOSED_INDEX };

interface Options {
  props: SmartBottomSheetProps;
  modal: boolean;
  animationConfig: AnimationConfig;
  /** Snap points as heights, `null` while something is not measured yet. */
  points: number[] | null;
  containerHeight: number;
  maxHeight: number;
  /** Called when a closed sheet is removed, to forget its measurements. */
  onUnmount: () => void;
}

/**
 * Owns the state of the sheet: whether it is mounted, where it is going, and
 * which callbacks are due. Positions live on the UI thread; React only renders
 * when the sheet is mounted, starts closing or is removed.
 */
export function useSheetController({
  props,
  modal,
  animationConfig,
  points,
  containerHeight,
  maxHeight,
  onUnmount,
}: Options) {
  const id = useId();
  /** Stacking order while mounted, otherwise `null`. */
  const [order, setOrder] = useState<number | null>(null);
  const [isClosing, setIsClosing] = useState(false);

  const target = useRef<Target>(CLOSED);
  /** Set when a movement has to wait for measurements. */
  const isPending = useRef(false);
  const isMounted = useRef(false);
  const stackOrder = useRef(0);
  const skipAnimation = useRef(false);
  const settledIndex = useRef(CLOSED_INDEX);
  const announcedIndex = useRef(CLOSED_INDEX);
  const dismissReason = useRef<DismissReason | undefined>(undefined);

  const addToStack = useEvent(() =>
    sheetStack.add({
      id,
      order: stackOrder.current,
      modal,
      close: methods.close,
      onBackPress: handleBackPress,
    })
  );

  const handleMoveStart = useEvent((index: number, reason?: DismissReason) => {
    if (reason) {
      dismissReason.current = reason;
    }
    // A movement to the current index keeps a custom height, if there is one.
    if (index !== target.current.index) {
      target.current = { index };
    }
    if (index === CLOSED_INDEX) {
      setIsClosing(true);
      sheetStack.remove(id);
    } else if (isMounted.current) {
      // Also covers a sheet that was closing when the user caught it.
      setIsClosing(false);
      addToStack();
    }
    const from = announcedIndex.current;
    if (from !== index) {
      announcedIndex.current = index;
      props.onAnimate?.(from, index);
    }
  });

  const handleMoveEnd = useEvent((index: number) => {
    // The sheet was sent elsewhere while this message was on its way.
    if (!isMounted.current || index !== target.current.index) {
      return;
    }
    const previous = settledIndex.current;
    settledIndex.current = index;

    if (index === CLOSED_INDEX) {
      isMounted.current = false;
      setOrder(null);
      setIsClosing(false);
      onUnmount();
    }
    if (previous !== index) {
      props.onChange?.(index);
    }
    if (index === CLOSED_INDEX) {
      const reason = dismissReason.current;
      dismissReason.current = undefined;
      if (reason) {
        props.onDismiss?.(reason);
      }
      props.onClose?.();
    } else if (previous === CLOSED_INDEX) {
      props.onOpen?.();
    }
  });

  const animation = useSheetAnimation({
    config: animationConfig,
    onMoveStart: handleMoveStart,
    onMoveEnd: handleMoveEnd,
  });

  const getHeight = ({ index, size }: Target, heights: number[]) =>
    size === undefined
      ? heights[index]!
      : clamp(resolveSize(size, containerHeight), 1, maxHeight);

  const moveTo = useEvent((next: Target) => {
    target.current = next;
    if (next.index === CLOSED_INDEX) {
      isPending.current = false;
      scheduleOnUI(animation.moveTo, { index: CLOSED_INDEX, height: 0 });
      return;
    }
    if (!points) {
      isPending.current = true;
      return;
    }
    isPending.current = false;
    const animated = !skipAnimation.current;
    skipAnimation.current = false;
    scheduleOnUI(animation.moveTo, {
      index: next.index,
      height: getHeight(next, points),
      animated,
    });
  });

  const toValidIndex = useEvent((index: number) => {
    const count = points?.length ?? props.snapPoints?.length ?? 1;
    if (__DEV__ && (!Number.isInteger(index) || index < 0 || index >= count)) {
      console.warn(
        `[react-native-sheetify] Snap point ${index} does not exist, there are ${count}.`
      );
    }
    return clamp(Math.round(index) || 0, 0, count - 1);
  });

  const open = useEvent((index?: number) => {
    const isOpen = target.current.index !== CLOSED_INDEX;
    if (isOpen && index === undefined) {
      return;
    }
    const next = { index: toValidIndex(index ?? props.initialSnapPoint ?? 0) };
    if (!isOpen) {
      dismissReason.current = undefined;
      isMounted.current = true;
      stackOrder.current = sheetStack.nextOrder();
      setOrder(stackOrder.current);
      setIsClosing(false);
      addToStack();
    }
    moveTo(next);
  });

  const requestClose = useEvent((reason?: DismissReason) => {
    if (target.current.index === CLOSED_INDEX) {
      return;
    }
    dismissReason.current = reason;
    sheetStack.remove(id);
    moveTo(CLOSED);
  });

  const close = useEvent(() => requestClose());

  const handleBackPress = useEvent(() => {
    if (props.closeOnBackPress !== false) {
      requestClose('backButton');
    }
  });

  /** Runs when the sheet is open, as the other methods do not open it. */
  const snapToIndex = useEvent((index: number) => {
    if (target.current.index !== CLOSED_INDEX) {
      moveTo({ index: toValidIndex(index) });
    }
  });

  const expand = useEvent(() => {
    if (points) {
      snapToIndex(points.indexOf(maxOf(points)));
    }
  });

  const collapse = useEvent(() => {
    if (points) {
      snapToIndex(points.indexOf(minOf(points)));
    }
  });

  const snapToPosition = useEvent((size: SheetSize) => {
    if (target.current.index === CLOSED_INDEX || !points) {
      return;
    }
    const height = getHeight({ index: 0, size }, points);
    moveTo({ index: findNearestIndex(height, points), size });
  });

  const methods = useMemo<SheetMethods>(
    () => ({ open, close, expand, collapse, snapToIndex, snapToPosition }),
    [open, close, expand, collapse, snapToIndex, snapToPosition]
  );

  // Follow the snap points: the first time they are known, and whenever they
  // change because of a rotation, new content or new props.
  const pointsKey = points?.join();
  const syncPoints = useEvent(() => {
    if (!points) {
      return;
    }
    const isOpen = target.current.index !== CLOSED_INDEX;
    const next = isOpen
      ? {
          ...target.current,
          index: Math.min(target.current.index, points.length - 1),
        }
      : CLOSED;
    const height = isOpen ? getHeight(next, points) : 0;
    const shouldOpen = isPending.current;
    const {
      points: sharedPoints,
      isDragging,
      position,
      moveTo: move,
    } = animation;
    const animated = !skipAnimation.current;
    target.current = next;
    isPending.current = false;
    if (isOpen) {
      skipAnimation.current = false;
    }

    scheduleOnUI(() => {
      'worklet';
      sharedPoints.value = points;
      // A sheet that is being dragged picks up the new points on release.
      if (isOpen && !isDragging.value) {
        if (shouldOpen || position.value !== height) {
          move({ index: next.index, height, animated });
        }
      }
    });
  });
  useEffect(syncPoints, [pointsKey, syncPoints]);

  // Open on mount, and follow the `visible` prop.
  const { visible, name } = props;
  const applyVisibility = useEvent((isFirst: boolean) => {
    const shouldOpen = visible ?? (isFirst && (props.defaultOpen ?? !modal));
    if (shouldOpen) {
      skipAnimation.current = isFirst && props.animateOnMount === false;
      open();
    } else if (visible === false) {
      close();
    }
  });
  const hasApplied = useRef(false);
  useEffect(() => {
    applyVisibility(!hasApplied.current);
    hasApplied.current = true;
  }, [visible, applyVisibility]);

  useEffect(
    () => (name ? sheetStack.register(name, methods) : undefined),
    [name, methods]
  );
  useEffect(() => () => sheetStack.remove(id), [id]);

  return {
    animation,
    methods,
    order,
    isClosing,
    requestClose,
    getCurrentIndex: useEvent(() => settledIndex.current),
    isOpen: useEvent(() => target.current.index !== CLOSED_INDEX),
  };
}
