import { useContext, useMemo } from 'react';
import type { ComponentType, Ref } from 'react';
import { FlatList, ScrollView, SectionList } from 'react-native';
import type {
  FlatListProps,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollViewProps,
  SectionListProps,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { SheetScrollContext } from '../hooks/useBottomSheet';
import { useEvent } from '../hooks/useEvent';

type ScrollEvent = NativeSyntheticEvent<NativeScrollEvent>;

interface ScrollableProps {
  onScroll?: unknown;
  refreshControl?: unknown;
  onRefresh?: unknown;
  scrollEventThrottle?: number;
}

/**
 * Makes a scrollable component work inside a sheet: it scrolls when it can,
 * and drags the sheet otherwise. Use it for lists from other libraries.
 */
export function createSheetScrollable<Props extends object>(
  Component: ComponentType<Props>
): ComponentType<Props & { ref?: Ref<unknown> }> {
  const AnimatedComponent = Animated.createAnimatedComponent(
    Component as ComponentType<object>
  ) as ComponentType<Record<string, unknown>>;

  function SheetScrollable(props: ScrollableProps & { ref?: Ref<unknown> }) {
    const { ref, onScroll, ...rest } = props;
    const context = useContext(SheetScrollContext);
    if (!context) {
      throw new Error(
        '[react-native-sheetify] Sheet scrollables must be used inside a SmartBottomSheet.'
      );
    }
    const { contentGesture, isTouchingScrollable, activeScrollOffset } =
      context;

    const offset = useSharedValue(0);
    // Pulling down at the top refreshes, so it should not move the sheet.
    const canRefresh = Boolean(rest.refreshControl || rest.onRefresh);

    const native = useMemo(
      () =>
        Gesture.Native()
          .requireExternalGestureToFail(contentGesture)
          .onTouchesDown(() => {
            'worklet';
            isTouchingScrollable.value = true;
            activeScrollOffset.value = canRefresh ? Infinity : offset.value;
          }),
      [
        contentGesture,
        isTouchingScrollable,
        activeScrollOffset,
        canRefresh,
        offset,
      ]
    );

    const hasScrollListener = typeof onScroll === 'function';
    const forwardScroll = useEvent((nativeEvent: NativeScrollEvent) =>
      (onScroll as (event: ScrollEvent) => void)({
        nativeEvent,
      } as ScrollEvent)
    );
    const handleScroll = useAnimatedScrollHandler((event) => {
      offset.value = event.contentOffset.y;
      if (hasScrollListener) {
        scheduleOnRN(forwardScroll, event as unknown as NativeScrollEvent);
      }
    });

    return (
      <GestureDetector gesture={native}>
        <AnimatedComponent
          scrollEventThrottle={16}
          {...rest}
          ref={ref}
          onScroll={handleScroll}
        />
      </GestureDetector>
    );
  }

  SheetScrollable.displayName = `Sheet(${Component.displayName ?? Component.name ?? 'Scrollable'})`;
  return SheetScrollable as unknown as ComponentType<
    Props & { ref?: Ref<unknown> }
  >;
}

export const SheetScrollView = createSheetScrollable(
  ScrollView as unknown as ComponentType<ScrollViewProps>
) as ComponentType<ScrollViewProps & { ref?: Ref<ScrollView> }>;

export const SheetFlatList = createSheetScrollable(
  FlatList as unknown as ComponentType<FlatListProps<unknown>>
) as unknown as <Item>(
  props: FlatListProps<Item> & { ref?: Ref<FlatList<Item>> }
) => React.ReactElement;

export const SheetSectionList = createSheetScrollable(
  SectionList as unknown as ComponentType<SectionListProps<unknown>>
) as unknown as <Item, Section = object>(
  props: SectionListProps<Item, Section> & {
    ref?: Ref<SectionList<Item, Section>>;
  }
) => React.ReactElement;
