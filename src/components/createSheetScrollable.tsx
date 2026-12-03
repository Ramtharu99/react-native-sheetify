import { useContext, useEffect, useMemo, useRef } from 'react';
import type { ComponentType, Ref } from 'react';
import { FlatList, ScrollView, SectionList, TextInput } from 'react-native';
import type {
  FlatListProps,
  HostInstance,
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
import { INPUT_SCROLL_MARGIN } from '../constants/defaults';
import { SheetScrollContext } from '../hooks/useBottomSheet';
import { useEvent } from '../hooks/useEvent';

type ScrollEvent = NativeSyntheticEvent<NativeScrollEvent>;

interface ScrollableProps {
  onScroll?: unknown;
  refreshControl?: unknown;
  onRefresh?: unknown;
  scrollEventThrottle?: number;
}

/** What the supported scrollables have in common. All of it is optional. */
interface ScrollableInstance {
  scrollTo?: (options: { y: number; animated: boolean }) => void;
  getScrollResponder?: () => ScrollableInstance | null | undefined;
  getNativeScrollRef?: () => HostInstance | null | undefined;
}

function getScroller(
  instance: ScrollableInstance | null
): ScrollableInstance | null {
  return instance?.getScrollResponder?.() ?? instance;
}

/** The layout of the sheet has to adapt to the keyboard before measuring. */
const KEYBOARD_LAYOUT_DELAY = 100;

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
    const {
      contentGesture,
      isTouchingScrollable,
      activeScrollOffset,
      subscribeToInputFocus,
    } = context;

    const instance = useRef<ScrollableInstance | null>(null);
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

    useEffect(() => {
      let timeout: ReturnType<typeof setTimeout> | undefined;
      const scrollToInput = () => {
        const input = TextInput.State.currentlyFocusedInput();
        const scroller = getScroller(instance.current);
        const scrollNode = scroller?.getNativeScrollRef?.();
        if (!input || !scrollNode || !scrollNode.contains?.(input)) {
          return;
        }
        scrollNode.measureInWindow((_sx, top, _sw, height) => {
          input.measureInWindow((_ix, inputTop, _iw, inputHeight) => {
            const below =
              inputTop + inputHeight + INPUT_SCROLL_MARGIN - (top + height);
            const above = inputTop - INPUT_SCROLL_MARGIN - top;
            const distance = below > 0 ? Math.min(below, above) : above;
            if (below > 0 || above < 0) {
              scroller?.scrollTo?.({
                y: Math.max(0, offset.value + distance),
                animated: true,
              });
            }
          });
        });
      };
      const unsubscribe = subscribeToInputFocus(() => {
        clearTimeout(timeout);
        timeout = setTimeout(scrollToInput, KEYBOARD_LAYOUT_DELAY);
      });
      return () => {
        clearTimeout(timeout);
        unsubscribe();
      };
    }, [subscribeToInputFocus, offset]);

    const setRef = useEvent((value: unknown) => {
      instance.current = value as ScrollableInstance | null;
      if (typeof ref === 'function') {
        ref(value);
      } else if (ref) {
        ref.current = value;
      }
    });

    return (
      <GestureDetector gesture={native}>
        <AnimatedComponent
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={16}
          {...rest}
          ref={setRef}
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
